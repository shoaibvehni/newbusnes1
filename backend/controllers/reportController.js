const { query } = require('../config/database');

exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const revenueResult = await query(
      `SELECT COALESCE(SUM(commission_amount), 0) as total_revenue FROM bookings WHERE user_id = $1 AND status != 'cancelled'`,
      [userId]
    );

    const expenseResult = await query(
      'SELECT COALESCE(SUM(amount), 0) as total_expenses FROM expenses WHERE user_id = $1',
      [userId]
    );

    const clientCount = await query('SELECT COUNT(*) FROM clients WHERE user_id = $1', [userId]);
    const bookingCount = await query(`SELECT COUNT(*) FROM bookings WHERE user_id = $1 AND status != 'cancelled'`, [userId]);

    const invoiceStats = await query(
      `SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as total
       FROM invoices WHERE user_id = $1 GROUP BY status`,
      [userId]
    );

    const totalRevenue = parseFloat(revenueResult.rows[0].total_revenue);
    const totalExpenses = parseFloat(expenseResult.rows[0].total_expenses);

    res.json({
      totalRevenue,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
      totalClients: parseInt(clientCount.rows[0].count),
      totalBookings: parseInt(bookingCount.rows[0].count),
      invoiceStats: invoiceStats.rows,
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getMonthlyReport = async (req, res) => {
  try {
    const { year, month } = req.query;
    const userId = req.user.id;
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    const bookings = await query(
      `SELECT b.*, c.name as client_name FROM bookings b
       LEFT JOIN clients c ON b.client_id = c.id
       WHERE b.user_id = $1 AND b.booking_date BETWEEN $2 AND $3 AND b.status != 'cancelled'
       ORDER BY b.booking_date`,
      [userId, startDate, endDate]
    );

    const expenses = await query(
      `SELECT e.*, c.name as client_name FROM expenses e
       LEFT JOIN clients c ON e.client_id = c.id
       WHERE e.user_id = $1 AND e.expense_date BETWEEN $2 AND $3
       ORDER BY e.expense_date`,
      [userId, startDate, endDate]
    );

    const commissionTotal = bookings.rows.reduce((sum, b) => sum + parseFloat(b.commission_amount || 0), 0);
    const expenseTotal = expenses.rows.reduce((sum, e) => sum + parseFloat(e.amount), 0);

    const expensesByCategory = {};
    expenses.rows.forEach((e) => {
      if (!expensesByCategory[e.category]) expensesByCategory[e.category] = 0;
      expensesByCategory[e.category] += parseFloat(e.amount);
    });

    res.json({
      period: { year: parseInt(year), month: parseInt(month) },
      summary: {
        totalCommissions: commissionTotal,
        totalExpenses: expenseTotal,
        netProfit: commissionTotal - expenseTotal,
        bookingCount: bookings.rows.length,
      },
      bookings: bookings.rows,
      expenses: expenses.rows,
      expensesByCategory,
    });
  } catch (err) {
    console.error('Monthly report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getYearlyReport = async (req, res) => {
  try {
    const { year } = req.query;
    const userId = req.user.id;

    const monthlyRevenue = await query(
      `SELECT EXTRACT(MONTH FROM booking_date) as month,
       COALESCE(SUM(commission_amount), 0) as revenue,
       COUNT(*) as booking_count
       FROM bookings WHERE user_id = $1 AND EXTRACT(YEAR FROM booking_date) = $2 AND status != 'cancelled'
       GROUP BY EXTRACT(MONTH FROM booking_date) ORDER BY month`,
      [userId, year]
    );

    const monthlyExpenses = await query(
      `SELECT EXTRACT(MONTH FROM expense_date) as month,
       COALESCE(SUM(amount), 0) as expenses
       FROM expenses WHERE user_id = $1 AND EXTRACT(YEAR FROM expense_date) = $2
       GROUP BY EXTRACT(MONTH FROM expense_date) ORDER BY month`,
      [userId, year]
    );

    const expensesByCategory = await query(
      `SELECT category, COALESCE(SUM(amount), 0) as total
       FROM expenses WHERE user_id = $1 AND EXTRACT(YEAR FROM expense_date) = $2
       GROUP BY category ORDER BY total DESC`,
      [userId, year]
    );

    const topClients = await query(
      `SELECT c.name, COALESCE(SUM(b.commission_amount), 0) as total_commission, COUNT(b.id) as booking_count
       FROM bookings b JOIN clients c ON b.client_id = c.id
       WHERE b.user_id = $1 AND EXTRACT(YEAR FROM b.booking_date) = $2 AND b.status != 'cancelled'
       GROUP BY c.name ORDER BY total_commission DESC LIMIT 10`,
      [userId, year]
    );

    const totalRevenue = monthlyRevenue.rows.reduce((sum, r) => sum + parseFloat(r.revenue), 0);
    const totalExpenses = monthlyExpenses.rows.reduce((sum, r) => sum + parseFloat(r.expenses), 0);

    res.json({
      year: parseInt(year),
      summary: { totalRevenue, totalExpenses, netProfit: totalRevenue - totalExpenses },
      monthlyRevenue: monthlyRevenue.rows,
      monthlyExpenses: monthlyExpenses.rows,
      expensesByCategory: expensesByCategory.rows,
      topClients: topClients.rows,
    });
  } catch (err) {
    console.error('Yearly report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getTaxSummary = async (req, res) => {
  try {
    const { year, format = 'us' } = req.query;
    const userId = req.user.id;

    const totalIncome = await query(
      `SELECT COALESCE(SUM(commission_amount), 0) as total
       FROM bookings WHERE user_id = $1 AND EXTRACT(YEAR FROM booking_date) = $2 AND status != 'cancelled'`,
      [userId, year]
    );

    const deductibleExpenses = await query(
      `SELECT category, COALESCE(SUM(amount), 0) as total
       FROM expenses WHERE user_id = $1 AND EXTRACT(YEAR FROM expense_date) = $2
       GROUP BY category ORDER BY total DESC`,
      [userId, year]
    );

    const quarterlyIncome = await query(
      `SELECT EXTRACT(QUARTER FROM booking_date) as quarter,
       COALESCE(SUM(commission_amount), 0) as income
       FROM bookings WHERE user_id = $1 AND EXTRACT(YEAR FROM booking_date) = $2 AND status != 'cancelled'
       GROUP BY EXTRACT(QUARTER FROM booking_date) ORDER BY quarter`,
      [userId, year]
    );

    const totalExpenseAmount = deductibleExpenses.rows.reduce((sum, e) => sum + parseFloat(e.total), 0);
    const grossIncome = parseFloat(totalIncome.rows[0].total);

    res.json({
      year: parseInt(year),
      format,
      grossIncome,
      totalDeductibleExpenses: totalExpenseAmount,
      taxableIncome: grossIncome - totalExpenseAmount,
      expenseBreakdown: deductibleExpenses.rows,
      quarterlyIncome: quarterlyIncome.rows,
    });
  } catch (err) {
    console.error('Tax summary error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
