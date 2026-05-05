const { query } = require('../config/database');

exports.getAll = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let sql = 'SELECT * FROM clients WHERE user_id = $1';
    const params = [req.user.id];

    if (search) {
      sql += ' AND (name ILIKE $2 OR email ILIKE $2 OR company ILIKE $2)';
      params.push(`%${search}%`);
    }

    sql += ' ORDER BY created_at DESC';

    const countResult = await query(
      sql.replace('SELECT *', 'SELECT COUNT(*)'),
      params
    );

    sql += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await query(sql, params);

    res.json({
      clients: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit),
    });
  } catch (err) {
    console.error('Get clients error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM clients WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get client error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, email, phone, company, address, city, country, currency, notes } = req.body;

    const result = await query(
      `INSERT INTO clients (user_id, name, email, phone, company, address, city, country, currency, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [req.user.id, name, email, phone, company, address, city, country, currency || 'USD', notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create client error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { name, email, phone, company, address, city, country, currency, notes, is_active } = req.body;

    const result = await query(
      `UPDATE clients SET name = COALESCE($1, name), email = COALESCE($2, email),
       phone = COALESCE($3, phone), company = COALESCE($4, company),
       address = COALESCE($5, address), city = COALESCE($6, city),
       country = COALESCE($7, country), currency = COALESCE($8, currency),
       notes = COALESCE($9, notes), is_active = COALESCE($10, is_active)
       WHERE id = $11 AND user_id = $12 RETURNING *`,
      [name, email, phone, company, address, city, country, currency, notes, is_active, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update client error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM clients WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json({ message: 'Client deleted successfully' });
  } catch (err) {
    console.error('Delete client error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
