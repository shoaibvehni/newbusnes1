import { useState, useEffect, useCallback } from 'react';
import { HiOutlineCash, HiOutlineTrendingDown, HiOutlineTrendingUp, HiOutlineUsers, HiOutlineCalendar } from 'react-icons/hi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { dashboardApi } from '../services/api';
import { formatCurrency, formatDate, getStatusColor } from '../utils/helpers';
import toast from 'react-hot-toast';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const { data: res } = await dashboardApi.getStats();
      setData(res);
    } catch {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="spinner" /></div>;
  if (!data) return <div className="text-center text-gray-500 py-12">No data available</div>;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const chartData = monthNames.map((name, i) => {
    const rev = data.monthlyRevenue.find((r) => parseInt(r.month) === i + 1);
    const exp = data.monthlyExpenses.find((e) => parseInt(e.month) === i + 1);
    return { name, revenue: rev ? parseFloat(rev.revenue) : 0, expenses: exp ? parseFloat(exp.expenses) : 0 };
  });

  const pieData = data.expenseByCategory.map((c) => ({
    name: c.category.charAt(0).toUpperCase() + c.category.slice(1),
    value: parseFloat(c.total),
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={HiOutlineCash} label="Total Revenue" value={formatCurrency(data.stats.totalRevenue)} color="text-emerald-600" bg="bg-emerald-50 dark:bg-emerald-900/20" />
        <StatCard icon={HiOutlineTrendingDown} label="Total Expenses" value={formatCurrency(data.stats.totalExpenses)} color="text-red-600" bg="bg-red-50 dark:bg-red-900/20" />
        <StatCard icon={HiOutlineTrendingUp} label="Net Profit" value={formatCurrency(data.stats.netProfit)} color={data.stats.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'} bg="bg-blue-50 dark:bg-blue-900/20" />
        <StatCard icon={HiOutlineUsers} label="Total Clients" value={data.stats.totalClients} color="text-blue-600" bg="bg-blue-50 dark:bg-blue-900/20" />
        <StatCard icon={HiOutlineCalendar} label="Total Bookings" value={data.stats.totalBookings} color="text-purple-600" bg="bg-purple-50 dark:bg-purple-900/20" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue vs Expenses</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
              <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Revenue" />
              <Bar dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} name="Expenses" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Expenses by Category</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-gray-500 text-center py-8">No expenses recorded</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Bookings</h3>
          <div className="space-y-3">
            {data.recentBookings.length > 0 ? data.recentBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{b.client_name || 'Unknown'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{b.destination} - {formatDate(b.booking_date)}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{formatCurrency(b.booking_amount, b.currency)}</p>
                  <span className={`badge ${getStatusColor(b.status)}`}>{b.status}</span>
                </div>
              </div>
            )) : <p className="text-gray-500 text-center py-4">No bookings yet</p>}
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Expenses</h3>
          <div className="space-y-3">
            {data.recentExpenses.length > 0 ? data.recentExpenses.map((e) => (
              <div key={e.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{e.description}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{e.category} - {formatDate(e.expense_date)}</p>
                </div>
                <p className="font-medium text-red-600 text-sm">{formatCurrency(e.amount, e.currency)}</p>
              </div>
            )) : <p className="text-gray-500 text-center py-4">No expenses yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div className="stat-card">
      <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center mb-3`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`text-xl font-bold ${color} mt-1`}>{value}</p>
    </div>
  );
}
