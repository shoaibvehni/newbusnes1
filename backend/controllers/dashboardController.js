const { query } = require('../config/database');

exports.getStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const [revenueRes, expenseRes, clientRes, bookingRes, recentBookings, recentExpenses, monthlyData] = await Promise.all([
      query(`SELECT COALESCE(SUM(commission_amount), 0) as total FROM bookings WHERE user_id = $1 AND status != 'cancelled'`, [userId]),
      query('SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = $1', [userId]),
      query('SELECT COUNT(*) as count FROM clients WHERE user_id = $1 AND is_active = true', [userId]),
      query(`SELECT COUNT(*) as count FROM bookings WHERE user_id = $1 AND status != 'cancelled'`, [userId]),
      query(
        `SELECT b.*, c.name as client_name FROM bookings b
         LEFT JOIN clients c ON b.client_id = c.id
         WHERE b.user_id = $1 ORDER BY b.created_at DESC LIMIT 5`, [userId]
      ),
      query(
        `SELECT e.*, c.name as client_name FROM expenses e
         LEFT JOIN clients c ON e.client_id = c.id
         WHERE e.user_id = $1 ORDER BY e.created_at DESC LIMIT 5`, [userId]
      ),
      query(
        `SELECT
           EXTRACT(MONTH FROM booking_date) as month,
           EXTRACT(YEAR FROM booking_date) as year,
           COALESCE(SUM(commission_amount), 0) as revenue
         FROM bookings
         WHERE user_id = $1 AND status != 'cancelled'
           AND booking_date >= NOW() - INTERVAL '12 months'
         GROUP BY EXTRACT(YEAR FROM booking_date), EXTRACT(MONTH FROM booking_date)
         ORDER BY year, month`, [userId]
      ),
    ]);

    const monthlyExpenseData = await query(
      `SELECT
         EXTRACT(MONTH FROM expense_date) as month,
         EXTRACT(YEAR FROM expense_date) as year,
         COALESCE(SUM(amount), 0) as expenses
       FROM expenses
       WHERE user_id = $1 AND expense_date >= NOW() - INTERVAL '12 months'
       GROUP BY EXTRACT(YEAR FROM expense_date), EXTRACT(MONTH FROM expense_date)
       ORDER BY year, month`, [userId]
    );

    const expenseByCategory = await query(
      `SELECT category, COALESCE(SUM(amount), 0) as total
       FROM expenses WHERE user_id = $1
       GROUP BY category ORDER BY total DESC`, [userId]
    );

    const totalRevenue = parseFloat(revenueRes.rows[0].total);
    const totalExpenses = parseFloat(expenseRes.rows[0].total);

    res.json({
      stats: {
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
        totalClients: parseInt(clientRes.rows[0].count),
        totalBookings: parseInt(bookingRes.rows[0].count),
      },
      recentBookings: recentBookings.rows,
      recentExpenses: recentExpenses.rows,
      monthlyRevenue: monthlyData.rows,
      monthlyExpenses: monthlyExpenseData.rows,
      expenseByCategory: expenseByCategory.rows,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
