const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const { query, getClient } = require('../config/database');

const REQUIRED_BOOKING_FIELDS = ['client_name', 'booking_date', 'booking_amount'];
const REQUIRED_EXPENSE_FIELDS = ['category', 'description', 'amount', 'expense_date'];

const normalizeHeaders = (headers) => {
  return headers.map((h) =>
    h.toString().trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
  );
};

const validateBookingRow = (row, rowIndex) => {
  const errors = [];
  if (!row.client_name) errors.push({ row: rowIndex, field: 'client_name', message: 'Client name is required' });
  if (!row.booking_date) errors.push({ row: rowIndex, field: 'booking_date', message: 'Booking date is required' });
  if (!row.booking_amount || isNaN(parseFloat(row.booking_amount))) {
    errors.push({ row: rowIndex, field: 'booking_amount', message: 'Valid booking amount is required' });
  }
  return errors;
};

const validateExpenseRow = (row, rowIndex) => {
  const errors = [];
  const validCategories = ['hotel', 'transport', 'food', 'miscellaneous', 'office', 'marketing', 'insurance', 'tax', 'other'];
  if (!row.category || !validCategories.includes(row.category.toLowerCase())) {
    errors.push({ row: rowIndex, field: 'category', message: `Category must be one of: ${validCategories.join(', ')}` });
  }
  if (!row.description) errors.push({ row: rowIndex, field: 'description', message: 'Description is required' });
  if (!row.amount || isNaN(parseFloat(row.amount))) {
    errors.push({ row: rowIndex, field: 'amount', message: 'Valid amount is required' });
  }
  if (!row.expense_date) errors.push({ row: rowIndex, field: 'expense_date', message: 'Expense date is required' });
  return errors;
};

exports.uploadFile = async (req, res) => {
  const dbClient = await getClient();
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { type } = req.body;
    if (!type || !['bookings', 'expenses'].includes(type)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Type must be "bookings" or "expenses"' });
    }

    const filePath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();

    if (!['.csv', '.xlsx', '.xls'].includes(ext)) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'Only CSV and Excel files are supported' });
    }

    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const rawData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1 });

    if (rawData.length < 2) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'File must have at least a header row and one data row' });
    }

    const headers = normalizeHeaders(rawData[0]);
    const requiredFields = type === 'bookings' ? REQUIRED_BOOKING_FIELDS : REQUIRED_EXPENSE_FIELDS;
    const missingFields = requiredFields.filter((f) => !headers.includes(f));

    if (missingFields.length > 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({
        error: `Missing required columns: ${missingFields.join(', ')}`,
        requiredFields,
        foundFields: headers,
      });
    }

    await dbClient.query('BEGIN');

    const uploadLog = await dbClient.query(
      `INSERT INTO upload_logs (user_id, file_name, file_type, total_rows, status)
       VALUES ($1, $2, $3, $4, 'processing') RETURNING *`,
      [req.user.id, req.file.originalname, type, rawData.length - 1]
    );

    const allErrors = [];
    let successCount = 0;

    for (let i = 1; i < rawData.length; i++) {
      const rowObj = {};
      headers.forEach((h, idx) => {
        rowObj[h] = rawData[i][idx];
      });

      const rowErrors = type === 'bookings'
        ? validateBookingRow(rowObj, i + 1)
        : validateExpenseRow(rowObj, i + 1);

      if (rowErrors.length > 0) {
        allErrors.push(...rowErrors);
        continue;
      }

      try {
        await dbClient.query('SAVEPOINT sp_row');

        if (type === 'bookings') {
          let clientResult = await dbClient.query(
            'SELECT id FROM clients WHERE user_id = $1 AND name ILIKE $2 LIMIT 1',
            [req.user.id, rowObj.client_name.trim()]
          );

          let clientId;
          if (clientResult.rows.length === 0) {
            const newClient = await dbClient.query(
              'INSERT INTO clients (user_id, name, currency) VALUES ($1, $2, $3) RETURNING id',
              [req.user.id, rowObj.client_name.trim(), rowObj.currency || 'USD']
            );
            clientId = newClient.rows[0].id;
          } else {
            clientId = clientResult.rows[0].id;
          }

          await dbClient.query(
            `INSERT INTO bookings (user_id, client_id, booking_reference, description, booking_date,
             check_in_date, check_out_date, property_name, destination, booking_amount, currency, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
            [req.user.id, clientId, rowObj.booking_reference || null, rowObj.description || '',
             rowObj.booking_date, rowObj.check_in_date || null, rowObj.check_out_date || null,
             rowObj.property_name || null, rowObj.destination || null,
             parseFloat(rowObj.booking_amount), rowObj.currency || 'USD', rowObj.status || 'confirmed']
          );
        } else {
          await dbClient.query(
            `INSERT INTO expenses (user_id, category, description, amount, currency, expense_date, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [req.user.id, rowObj.category.toLowerCase(), rowObj.description,
             parseFloat(rowObj.amount), rowObj.currency || 'USD', rowObj.expense_date, rowObj.notes || null]
          );
        }

        await dbClient.query('RELEASE SAVEPOINT sp_row');
        successCount++;
      } catch (rowErr) {
        await dbClient.query('ROLLBACK TO SAVEPOINT sp_row');
        allErrors.push({ row: i + 1, message: rowErr.message });
      }
    }

    await dbClient.query(
      `UPDATE upload_logs SET successful_rows = $1, failed_rows = $2, error_log = $3, status = 'completed'
       WHERE id = $4`,
      [successCount, allErrors.length, JSON.stringify(allErrors), uploadLog.rows[0].id]
    );

    await dbClient.query('COMMIT');

    fs.unlinkSync(filePath);

    res.json({
      message: 'File processed successfully',
      totalRows: rawData.length - 1,
      successfulRows: successCount,
      failedRows: allErrors.length,
      errors: allErrors,
    });
  } catch (err) {
    await dbClient.query('ROLLBACK');
    if (req.file && req.file.path) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    dbClient.release();
  }
};

exports.getUploadHistory = async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM upload_logs WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Upload history error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
