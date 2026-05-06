import { useState, useEffect, useCallback } from 'react';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash } from 'react-icons/hi';
import { expensesApi, clientsApi, bookingsApi } from '../services/api';
import { formatCurrency, formatDate, formatDateInput, getCategoryIcon, EXPENSE_CATEGORIES, CURRENCIES } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [clients, setClients] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const emptyForm = { bookingId: '', clientId: '', category: 'hotel', description: '', amount: '', currency: 'USD', expenseDate: '', notes: '' };
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    try {
      const [eRes, cRes, bRes] = await Promise.all([
        expensesApi.getAll({ category: categoryFilter || undefined, limit: 100 }),
        clientsApi.getAll({ limit: 100 }),
        bookingsApi.getAll({ limit: 100 }),
      ]);
      setExpenses(eRes.data.expenses);
      setClients(cRes.data.clients);
      setBookings(bRes.data.bookings);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, [categoryFilter]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/filter change
  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await expensesApi.update(editing, form);
        toast.success('Expense updated');
      } else {
        await expensesApi.create(form);
        toast.success('Expense added');
      }
      setShowModal(false); setEditing(null); setForm(emptyForm); loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
  };

  const handleEdit = (exp) => {
    setEditing(exp.id);
    setForm({ bookingId: exp.booking_id || '', clientId: exp.client_id || '', category: exp.category, description: exp.description, amount: exp.amount, currency: exp.currency, expenseDate: formatDateInput(exp.expense_date), notes: exp.notes || '' });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    try { await expensesApi.delete(id); toast.success('Deleted'); loadData(); }
    catch { toast.error('Failed to delete'); }
  };

  const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Expenses</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Total: <span className="font-medium text-red-600">{formatCurrency(totalExpenses)}</span></p>
        </div>
        <div className="flex gap-3">
          <select className="input-field w-auto" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <button onClick={() => { setEditing(null); setForm(emptyForm); setShowModal(true); }} className="btn-primary flex items-center gap-2">
            <HiOutlinePlus className="w-4 h-4" /> Add Expense
          </button>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="spinner" /></div> : (
        <div className="table-container">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Description</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase hidden md:table-cell">Client</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase hidden sm:table-cell">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Amount</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {expenses.length > 0 ? expenses.map((exp) => (
                <tr key={exp.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3 text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{getCategoryIcon(exp.category)}</span>
                      <span className="capitalize text-gray-700 dark:text-gray-300">{exp.category}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{exp.description}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden md:table-cell">{exp.client_name || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{formatDate(exp.expense_date)}</td>
                  <td className="px-4 py-3 text-sm font-medium text-red-600 text-right">{formatCurrency(exp.amount, exp.currency)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => handleEdit(exp)} className="p-1 text-gray-400 hover:text-blue-600"><HiOutlinePencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(exp.id)} className="p-1 text-gray-400 hover:text-red-600 ml-1"><HiOutlineTrash className="w-4 h-4" /></button>
                  </td>
                </tr>
              )) : <tr><td colSpan="6" className="px-4 py-8 text-center text-gray-500">No expenses found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{editing ? 'Edit Expense' : 'Add Expense'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category *</label>
                <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description *</label>
                <input type="text" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount *</label>
                  <input type="number" step="0.01" className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Currency</label>
                  <select className="input-field" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                    {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
                <input type="date" className="input-field" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client</label>
                <select className="input-field" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                  <option value="">None</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Booking</label>
                <select className="input-field" value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
                  <option value="">None</option>
                  {bookings.map((b) => <option key={b.id} value={b.id}>{b.booking_reference || b.description || b.id}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                <textarea className="input-field" rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
