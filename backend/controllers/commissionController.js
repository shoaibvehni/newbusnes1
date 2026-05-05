const { query, getClient } = require('../config/database');

exports.getRules = async (req, res) => {
  try {
    const { clientId } = req.query;
    let sql = `SELECT cr.*, c.name as client_name
               FROM commission_rules cr
               LEFT JOIN clients c ON cr.client_id = c.id
               WHERE cr.user_id = $1`;
    const params = [req.user.id];

    if (clientId) {
      sql += ' AND cr.client_id = $2';
      params.push(clientId);
    }

    sql += ' ORDER BY cr.is_default DESC, cr.created_at DESC';
    const result = await query(sql, params);

    res.json(result.rows);
  } catch (err) {
    console.error('Get commission rules error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.createRule = async (req, res) => {
  const dbClient = await getClient();
  try {
    const { clientId, name, type, value, description, isDefault } = req.body;

    await dbClient.query('BEGIN');

    if (isDefault) {
      await dbClient.query(
        'UPDATE commission_rules SET is_default = false WHERE user_id = $1 AND is_default = true',
        [req.user.id]
      );
    }

    const result = await dbClient.query(
      `INSERT INTO commission_rules (user_id, client_id, name, type, value, description, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.user.id, clientId, name, type, value, description, isDefault || false]
    );

    await dbClient.query('COMMIT');
    res.status(201).json(result.rows[0]);
  } catch (err) {
    await dbClient.query('ROLLBACK');
    console.error('Create commission rule error:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    dbClient.release();
  }
};

exports.updateRule = async (req, res) => {
  const dbClient = await getClient();
  try {
    const { clientId, name, type, value, description, isDefault, isActive } = req.body;

    await dbClient.query('BEGIN');

    if (isDefault) {
      await dbClient.query(
        'UPDATE commission_rules SET is_default = false WHERE user_id = $1 AND is_default = true',
        [req.user.id]
      );
    }

    const result = await dbClient.query(
      `UPDATE commission_rules SET
       client_id = COALESCE($1, client_id),
       name = COALESCE($2, name),
       type = COALESCE($3, type),
       value = COALESCE($4, value),
       description = COALESCE($5, description),
       is_default = COALESCE($6, is_default),
       is_active = COALESCE($7, is_active)
       WHERE id = $8 AND user_id = $9 RETURNING *`,
      [clientId, name, type, value, description, isDefault, isActive, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      await dbClient.query('ROLLBACK');
      return res.status(404).json({ error: 'Commission rule not found' });
    }

    await dbClient.query('COMMIT');
    res.json(result.rows[0]);
  } catch (err) {
    await dbClient.query('ROLLBACK');
    console.error('Update commission rule error:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    dbClient.release();
  }
};

exports.deleteRule = async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM commission_rules WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Commission rule not found' });
    }

    res.json({ message: 'Commission rule deleted successfully' });
  } catch (err) {
    console.error('Delete commission rule error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.calculate = async (req, res) => {
  try {
    const { bookingAmount, ruleId, clientId } = req.body;

    let rule;
    if (ruleId) {
      const result = await query('SELECT * FROM commission_rules WHERE id = $1 AND user_id = $2', [ruleId, req.user.id]);
      rule = result.rows[0];
    } else if (clientId) {
      const result = await query(
        'SELECT * FROM commission_rules WHERE client_id = $1 AND user_id = $2 AND is_active = true ORDER BY created_at DESC LIMIT 1',
        [clientId, req.user.id]
      );
      rule = result.rows[0];
      if (!rule) {
        const defaultResult = await query(
          'SELECT * FROM commission_rules WHERE user_id = $1 AND is_default = true AND is_active = true LIMIT 1',
          [req.user.id]
        );
        rule = defaultResult.rows[0];
      }
    }

    if (!rule) {
      return res.status(404).json({ error: 'No commission rule found' });
    }

    const commissionAmount = rule.type === 'percentage'
      ? (bookingAmount * rule.value / 100)
      : parseFloat(rule.value);

    res.json({
      bookingAmount,
      rule: { id: rule.id, name: rule.name, type: rule.type, value: parseFloat(rule.value) },
      commissionAmount: parseFloat(commissionAmount.toFixed(2)),
    });
  } catch (err) {
    console.error('Calculate commission error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
