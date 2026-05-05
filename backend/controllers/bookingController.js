const { query } = require('../config/database');

exports.getAll = async (req, res) => {
  try {
    const { status, clientId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let sql = `SELECT b.*, c.name as client_name, cr.name as commission_rule_name
               FROM bookings b
               LEFT JOIN clients c ON b.client_id = c.id
               LEFT JOIN commission_rules cr ON b.commission_rule_id = cr.id
               WHERE b.user_id = $1`;
    const params = [req.user.id];
    let paramIdx = 2;

    if (status) {
      sql += ` AND b.status = $${paramIdx}`;
      params.push(status);
      paramIdx++;
    }

    if (clientId) {
      sql += ` AND b.client_id = $${paramIdx}`;
      params.push(clientId);
      paramIdx++;
    }

    sql += ' ORDER BY b.booking_date DESC';

    const countSql = sql.replace(/SELECT b\.\*, c\.name as client_name, cr\.name as commission_rule_name/, 'SELECT COUNT(*)');
    const countResult = await query(countSql, params);

    sql += ` LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await query(sql, params);

    res.json({
      bookings: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit),
    });
  } catch (err) {
    console.error('Get bookings error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const result = await query(
      `SELECT b.*, c.name as client_name, cr.name as commission_rule_name
       FROM bookings b
       LEFT JOIN clients c ON b.client_id = c.id
       LEFT JOIN commission_rules cr ON b.commission_rule_id = cr.id
       WHERE b.id = $1 AND b.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get booking error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      clientId, commissionRuleId, bookingReference, description,
      bookingDate, checkInDate, checkOutDate, propertyName, destination,
      bookingAmount, currency, status, notes
    } = req.body;

    let commissionAmount = null;
    if (commissionRuleId) {
      const ruleResult = await query('SELECT * FROM commission_rules WHERE id = $1 AND user_id = $2', [commissionRuleId, req.user.id]);
      if (ruleResult.rows.length > 0) {
        const rule = ruleResult.rows[0];
        commissionAmount = rule.type === 'percentage'
          ? (bookingAmount * rule.value / 100)
          : rule.value;
      }
    }

    const result = await query(
      `INSERT INTO bookings (user_id, client_id, commission_rule_id, booking_reference, description,
       booking_date, check_in_date, check_out_date, property_name, destination,
       booking_amount, currency, commission_amount, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING *`,
      [req.user.id, clientId, commissionRuleId, bookingReference, description,
       bookingDate, checkInDate, checkOutDate, propertyName, destination,
       bookingAmount, currency || 'USD', commissionAmount, status || 'confirmed', notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const {
      clientId, commissionRuleId, bookingReference, description,
      bookingDate, checkInDate, checkOutDate, propertyName, destination,
      bookingAmount, currency, commissionAmount, status, notes
    } = req.body;

    const result = await query(
      `UPDATE bookings SET
       client_id = COALESCE($1, client_id),
       commission_rule_id = COALESCE($2, commission_rule_id),
       booking_reference = COALESCE($3, booking_reference),
       description = COALESCE($4, description),
       booking_date = COALESCE($5, booking_date),
       check_in_date = COALESCE($6, check_in_date),
       check_out_date = COALESCE($7, check_out_date),
       property_name = COALESCE($8, property_name),
       destination = COALESCE($9, destination),
       booking_amount = COALESCE($10, booking_amount),
       currency = COALESCE($11, currency),
       commission_amount = COALESCE($12, commission_amount),
       status = COALESCE($13, status),
       notes = COALESCE($14, notes)
       WHERE id = $15 AND user_id = $16 RETURNING *`,
      [clientId, commissionRuleId, bookingReference, description,
       bookingDate, checkInDate, checkOutDate, propertyName, destination,
       bookingAmount, currency, commissionAmount, status, notes,
       req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update booking error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM bookings WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json({ message: 'Booking deleted successfully' });
  } catch (err) {
    console.error('Delete booking error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
