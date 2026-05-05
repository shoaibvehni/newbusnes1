const { query, getClient } = require('../config/database');

exports.getAll = async (req, res) => {
  try {
    const { category, clientId, bookingId, startDate, endDate, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let sql = `SELECT e.*, c.name as client_name, b.booking_reference
               FROM expenses e
               LEFT JOIN clients c ON e.client_id = c.id
               LEFT JOIN bookings b ON e.booking_id = b.id
               WHERE e.user_id = $1`;
    const params = [req.user.id];
    let paramIdx = 2;

    if (category) {
      sql += ` AND e.category = $${paramIdx}`;
      params.push(category);
      paramIdx++;
    }
    if (clientId) {
      sql += ` AND e.client_id = $${paramIdx}`;
      params.push(clientId);
      paramIdx++;
    }
    if (bookingId) {
      sql += ` AND e.booking_id = $${paramIdx}`;
      params.push(bookingId);
      paramIdx++;
    }
    if (startDate) {
      sql += ` AND e.expense_date >= $${paramIdx}`;
      params.push(startDate);
      paramIdx++;
    }
    if (endDate) {
      sql += ` AND e.expense_date <= $${paramIdx}`;
      params.push(endDate);
      paramIdx++;
    }

    sql += ' ORDER BY e.expense_date DESC';

    const countSql = sql.replace(/SELECT e\.\*, c\.name as client_name, b\.booking_reference/, 'SELECT COUNT(*)');
    const countResult = await query(countSql, params);

    sql += ` LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await query(sql, params);

    res.json({
      expenses: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit),
    });
  } catch (err) {
    console.error('Get expenses error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const result = await query(
      `SELECT e.*, c.name as client_name, b.booking_reference
       FROM expenses e
       LEFT JOIN clients c ON e.client_id = c.id
       LEFT JOIN bookings b ON e.booking_id = b.id
       WHERE e.id = $1 AND e.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const splits = await query(
      'SELECT * FROM expense_splits WHERE expense_id = $1',
      [req.params.id]
    );

    res.json({ ...result.rows[0], splits: splits.rows });
  } catch (err) {
    console.error('Get expense error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { bookingId, clientId, category, description, amount, currency, expenseDate, notes, splits } = req.body;
    const isSplit = splits && splits.length > 0;

    const result = await client.query(
      `INSERT INTO expenses (user_id, booking_id, client_id, category, description, amount, currency, expense_date, is_split, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [req.user.id, bookingId, clientId, category, description, amount, currency || 'USD', expenseDate, isSplit, notes]
    );

    const expense = result.rows[0];

    if (isSplit) {
      for (const split of splits) {
        await client.query(
          `INSERT INTO expense_splits (expense_id, client_id, booking_id, amount, percentage)
           VALUES ($1, $2, $3, $4, $5)`,
          [expense.id, split.clientId, split.bookingId, split.amount, split.percentage]
        );
      }
    }

    await client.query('COMMIT');
    res.status(201).json(expense);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create expense error:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

exports.update = async (req, res) => {
  try {
    const { bookingId, clientId, category, description, amount, currency, expenseDate, notes } = req.body;

    const result = await query(
      `UPDATE expenses SET
       booking_id = COALESCE($1, booking_id),
       client_id = COALESCE($2, client_id),
       category = COALESCE($3, category),
       description = COALESCE($4, description),
       amount = COALESCE($5, amount),
       currency = COALESCE($6, currency),
       expense_date = COALESCE($7, expense_date),
       notes = COALESCE($8, notes)
       WHERE id = $9 AND user_id = $10 RETURNING *`,
      [bookingId, clientId, category, description, amount, currency, expenseDate, notes, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update expense error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM expenses WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({ message: 'Expense deleted successfully' });
  } catch (err) {
    console.error('Delete expense error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
