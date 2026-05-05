const { query, getClient } = require('../config/database');
const { generateInvoicePdf } = require('../services/pdfService');

exports.getAll = async (req, res) => {
  try {
    const { status, clientId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let sql = `SELECT i.*, c.name as client_name, c.email as client_email
               FROM invoices i
               LEFT JOIN clients c ON i.client_id = c.id
               WHERE i.user_id = $1`;
    const params = [req.user.id];
    let paramIdx = 2;

    if (status) {
      sql += ` AND i.status = $${paramIdx}`;
      params.push(status);
      paramIdx++;
    }
    if (clientId) {
      sql += ` AND i.client_id = $${paramIdx}`;
      params.push(clientId);
      paramIdx++;
    }

    sql += ' ORDER BY i.created_at DESC';

    const countSql = sql.replace(/SELECT i\.\*, c\.name as client_name, c\.email as client_email/, 'SELECT COUNT(*)');
    const countResult = await query(countSql, params);

    sql += ` LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await query(sql, params);

    res.json({
      invoices: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit),
    });
  } catch (err) {
    console.error('Get invoices error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const result = await query(
      `SELECT i.*, c.name as client_name, c.email as client_email, c.address as client_address,
       c.city as client_city, c.country as client_country, c.phone as client_phone,
       u.company_name, u.first_name as user_first_name, u.last_name as user_last_name, u.email as user_email
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       LEFT JOIN users u ON i.user_id = u.id
       WHERE i.id = $1 AND i.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const items = await query(
      'SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY created_at ASC',
      [req.params.id]
    );

    res.json({ ...result.rows[0], items: items.rows });
  } catch (err) {
    console.error('Get invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { clientId, issueDate, dueDate, currency, taxRate, notes, items } = req.body;

    const seqResult = await client.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM '[0-9]+$') AS INTEGER)), 0) + 1 AS next_num
       FROM invoices WHERE user_id = $1`,
      [req.user.id]
    );
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(seqResult.rows[0].next_num).padStart(3, '0')}`;

    let subtotal = 0;
    if (items) {
      for (const item of items) {
        subtotal += item.quantity * item.unitPrice;
      }
    }

    const taxAmount = taxRate ? (subtotal * taxRate / 100) : 0;
    const total = subtotal + taxAmount;

    const result = await client.query(
      `INSERT INTO invoices (user_id, client_id, invoice_number, issue_date, due_date, currency, subtotal, tax_rate, tax_amount, total, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [req.user.id, clientId, invoiceNumber, issueDate, dueDate, currency || 'USD', subtotal, taxRate || 0, taxAmount, total, notes]
    );

    const invoice = result.rows[0];

    if (items) {
      for (const item of items) {
        await client.query(
          `INSERT INTO invoice_items (invoice_id, booking_id, description, quantity, unit_price, total)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [invoice.id, item.bookingId, item.description, item.quantity, item.unitPrice, item.quantity * item.unitPrice]
        );
      }
    }

    await client.query('COMMIT');
    res.status(201).json(invoice);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

exports.update = async (req, res) => {
  try {
    const { status, dueDate, notes, taxRate } = req.body;

    if (taxRate != null) {
      const existing = await query(
        'SELECT subtotal FROM invoices WHERE id = $1 AND user_id = $2',
        [req.params.id, req.user.id]
      );
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: 'Invoice not found' });
      }
      const subtotal = parseFloat(existing.rows[0].subtotal);
      const newTaxAmount = subtotal * taxRate / 100;
      const newTotal = subtotal + newTaxAmount;

      const result = await query(
        `UPDATE invoices SET
         status = COALESCE($1, status),
         due_date = COALESCE($2, due_date),
         notes = COALESCE($3, notes),
         tax_rate = $4,
         tax_amount = $5,
         total = $6
         WHERE id = $7 AND user_id = $8 RETURNING *`,
        [status, dueDate, notes, taxRate, newTaxAmount, newTotal, req.params.id, req.user.id]
      );
      return res.json(result.rows[0]);
    }

    const result = await query(
      `UPDATE invoices SET
       status = COALESCE($1, status),
       due_date = COALESCE($2, due_date),
       notes = COALESCE($3, notes)
       WHERE id = $4 AND user_id = $5 RETURNING *`,
      [status, dueDate, notes, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM invoices WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({ message: 'Invoice deleted successfully' });
  } catch (err) {
    console.error('Delete invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.generatePdf = async (req, res) => {
  try {
    const invoiceResult = await query(
      `SELECT i.*, c.name as client_name, c.email as client_email, c.address as client_address,
       c.city as client_city, c.country as client_country, c.phone as client_phone,
       u.company_name, u.company_logo_url, u.first_name as user_first_name, u.last_name as user_last_name, u.email as user_email
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       LEFT JOIN users u ON i.user_id = u.id
       WHERE i.id = $1 AND i.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const items = await query(
      'SELECT * FROM invoice_items WHERE invoice_id = $1',
      [req.params.id]
    );

    const invoice = { ...invoiceResult.rows[0], items: items.rows };
    const pdfBuffer = await generateInvoicePdf(invoice);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${invoice.invoice_number}.pdf`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error('Generate PDF error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
