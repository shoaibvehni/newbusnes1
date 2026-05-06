import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { HiOutlineDownload } from 'react-icons/hi';
import { reportsApi } from '../services/api';
import { formatCurrency } from '../utils/helpers';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import toast from 'react-hot-toast';

const currentYear = new Date().getFullYear();
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Reports() {
  const [tab, setTab] = useState('yearly');
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [yearlyData, setYearlyData] = useState(null);
  const [monthlyData, setMonthlyData] = useState(null);
  const [taxData, setTaxData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'yearly') {
        const { data } = await reportsApi.getYearly({ year });
        setYearlyData(data);
      } else if (tab === 'monthly') {
        const { data } = await reportsApi.getMonthly({ year, month });
        setMonthlyData(data);
      } else {
        const { data } = await reportsApi.getTax({ year, format: 'us' });
        setTaxData(data);
      }
    } catch { toast.error('Failed to load report'); }
    finally { setLoading(false); }
  }, [tab, year, month]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on tab/filter change
  useEffect(() => { loadReport(); }, [loadReport]);

  const exportToExcel = (data, fileName) => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Report');
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([buf]), `${fileName}.xlsx`);
    toast.success('Report exported');
  };

  const yearlyChartData = yearlyData ? monthNames.map((name, i) => {
    const rev = yearlyData.monthlyRevenue.find((r) => parseInt(r.month) === i + 1);
    const exp = yearlyData.monthlyExpenses.find((e) => parseInt(e.month) === i + 1);
    return { name, revenue: rev ? parseFloat(rev.revenue) : 0, expenses: exp ? parseFloat(exp.expenses) : 0 };
  }) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h1>
        <div className="flex gap-3">
          <select className="input-field w-auto" value={year} onChange={(e) => setYear(parseInt(e.target.value))}>
            {[currentYear, currentYear - 1, currentYear - 2, 2024].filter((v, i, a) => a.indexOf(v) === i).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          {tab === 'monthly' && (
            <select className="input-field w-auto" value={month} onChange={(e) => setMonth(parseInt(e.target.value))}>
              {monthNames.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
            </select>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        {['yearly', 'monthly', 'tax'].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t === 'tax' ? 'Tax Summary' : `${t.charAt(0).toUpperCase() + t.slice(1)} Report`}
          </button>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="spinner" /></div> : (
        <>
          {tab === 'yearly' && yearlyData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Revenue</p>
                  <p className="text-2xl font-bold text-emerald-600">{formatCurrency(yearlyData.summary.totalRevenue)}</p>
                </div>
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Expenses</p>
                  <p className="text-2xl font-bold text-red-600">{formatCurrency(yearlyData.summary.totalExpenses)}</p>
                </div>
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Net Profit</p>
                  <p className={`text-2xl font-bold ${yearlyData.summary.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(yearlyData.summary.netProfit)}</p>
                </div>
              </div>

              <div className="card">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Revenue vs Expenses ({year})</h3>
                  <button onClick={() => exportToExcel(yearlyChartData, `yearly-report-${year}`)} className="btn-secondary text-sm flex items-center gap-1">
                    <HiOutlineDownload className="w-4 h-4" /> Export
                  </button>
                </div>
                <ResponsiveContainer width="100%" height={350}>
                  <LineChart data={yearlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip contentStyle={{ borderRadius: '8px' }} />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} name="Revenue" />
                    <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="Expenses" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {yearlyData.topClients.length > 0 && (
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Top Clients</h3>
                  <div className="space-y-3">
                    {yearlyData.topClients.map((c, i) => (
                      <div key={i} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-xs font-medium text-blue-600">{i + 1}</span>
                          <span className="font-medium text-gray-900 dark:text-white text-sm">{c.name}</span>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-emerald-600 text-sm">{formatCurrency(c.total_commission)}</p>
                          <p className="text-xs text-gray-500">{c.booking_count} bookings</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'monthly' && monthlyData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Commissions</p>
                  <p className="text-2xl font-bold text-emerald-600">{formatCurrency(monthlyData.summary.totalCommissions)}</p>
                </div>
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Expenses</p>
                  <p className="text-2xl font-bold text-red-600">{formatCurrency(monthlyData.summary.totalExpenses)}</p>
                </div>
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Net Profit</p>
                  <p className={`text-2xl font-bold ${monthlyData.summary.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(monthlyData.summary.netProfit)}</p>
                </div>
              </div>

              {Object.keys(monthlyData.expensesByCategory).length > 0 && (
                <div className="card">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Expenses by Category</h3>
                    <button onClick={() => exportToExcel(
                      Object.entries(monthlyData.expensesByCategory).map(([k, v]) => ({ category: k, amount: v })),
                      `monthly-expenses-${year}-${month}`
                    )} className="btn-secondary text-sm flex items-center gap-1">
                      <HiOutlineDownload className="w-4 h-4" /> Export
                    </button>
                  </div>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={Object.entries(monthlyData.expensesByCategory).map(([k, v]) => ({ category: k, amount: v }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="category" stroke="#6b7280" />
                      <YAxis stroke="#6b7280" />
                      <Tooltip contentStyle={{ borderRadius: '8px' }} />
                      <Bar dataKey="amount" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {tab === 'tax' && taxData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Gross Income</p>
                  <p className="text-2xl font-bold text-emerald-600">{formatCurrency(taxData.grossIncome)}</p>
                </div>
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Deductions</p>
                  <p className="text-2xl font-bold text-red-600">{formatCurrency(taxData.totalDeductibleExpenses)}</p>
                </div>
                <div className="stat-card">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Taxable Income</p>
                  <p className="text-2xl font-bold text-blue-600">{formatCurrency(taxData.taxableIncome)}</p>
                </div>
              </div>

              <div className="card">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Expense Deductions</h3>
                  <button onClick={() => exportToExcel(taxData.expenseBreakdown.map((e) => ({ category: e.category, total: e.total })), `tax-summary-${year}`)}
                    className="btn-secondary text-sm flex items-center gap-1">
                    <HiOutlineDownload className="w-4 h-4" /> Export
                  </button>
                </div>
                <div className="space-y-2">
                  {taxData.expenseBreakdown.map((e, i) => (
                    <div key={i} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <span className="capitalize text-sm text-gray-700 dark:text-gray-300">{e.category}</span>
                      <span className="font-medium text-sm text-red-600">{formatCurrency(e.total)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {taxData.quarterlyIncome.length > 0 && (
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quarterly Income</h3>
                  <div className="grid grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((q) => {
                      const qData = taxData.quarterlyIncome.find((qi) => parseInt(qi.quarter) === q);
                      return (
                        <div key={q} className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                          <p className="text-sm text-gray-500 dark:text-gray-400">Q{q}</p>
                          <p className="text-lg font-bold text-emerald-600">{formatCurrency(qData ? qData.income : 0)}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
