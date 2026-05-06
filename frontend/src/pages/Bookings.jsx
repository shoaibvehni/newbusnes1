import { useState, useEffect, useCallback } from 'react';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash } from 'react-icons/hi';
import { bookingsApi, clientsApi, commissionsApi } from '../services/api';
import { formatCurrency, formatDate, formatDateInput, getStatusColor, CURRENCIES, BOOKING_STATUSES } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [clients, setClients] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('');
  const emptyForm = { clientId: '', commissionRuleId: '', bookingReference: '', description: '', bookingDate: '', checkInDate: '', checkOutDate: '', propertyName: '', destination: '', bookingAmount: '', currency: 'USD', status: 'confirmed', notes: '' };
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    try {
      const [bRes, cRes, rRes] = await Promise.all([
        bookingsApi.getAll({ status: filter || undefined, limit: 100 }),
        clientsApi.getAll({ limit: 100 }),
        commissionsApi.getRules(),
      ]);
      setBookings(bRes.data.bookings);
      setClients(cRes.data.clients);
      setRules(rRes.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, [filter]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/filter change
  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await bookingsApi.update(editing, form);
        toast.success('Booking updated');
      } else {
        await bookingsApi.create(form);
        toast.success('Booking created');
      }
      setShowModal(false); setEditing(null); setForm(emptyForm); loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
  };

  const handleEdit = (b) => {
    setEditing(b.id);
    setForm({ clientId: b.client_id, commissionRuleId: b.commission_rule_id || '', bookingReference: b.booking_reference || '', description: b.description || '', bookingDate: formatDateInput(b.booking_date), checkInDate: formatDateInput(b.check_in_date), checkOutDate: formatDateInput(b.check_out_date), propertyName: b.property_name || '', destination: b.destination || '', bookingAmount: b.booking_amount, currency: b.currency, status: b.status, notes: b.notes || '' });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this booking?')) return;
    try { await bookingsApi.delete(id); toast.success('Deleted'); loadData(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Bookings</h1>
        <div className="flex gap-3">
          <select className="input-field w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button onClick={() => { setEditing(null); setForm(emptyForm); setShowModal(true); }} className="btn-primary flex items-center gap-2">
            <HiOutlinePlus className="w-4 h-4" /> Add Booking
          </button>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="spinner" /></div> : (
        <div className="table-container">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Reference</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Client</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase hidden md:table-cell">Destination</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase hidden sm:table-cell">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Amount</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase hidden lg:table-cell">Commission</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {bookings.length > 0 ? bookings.map((b) => (
                <tr key={b.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">{b.booking_reference || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{b.client_name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden md:table-cell">{b.destination || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{formatDate(b.booking_date)}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white text-right">{formatCurrency(b.booking_amount, b.currency)}</td>
                  <td className="px-4 py-3 text-sm text-emerald-600 font-medium text-right hidden lg:table-cell">{b.commission_amount ? formatCurrency(b.commission_amount, b.currency) : '-'}</td>
                  <td className="px-4 py-3 text-center"><span className={`badge ${getStatusColor(b.status)}`}>{b.status}</span></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => handleEdit(b)} className="p-1 text-gray-400 hover:text-blue-600"><HiOutlinePencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(b.id)} className="p-1 text-gray-400 hover:text-red-600 ml-1"><HiOutlineTrash className="w-4 h-4" /></button>
                  </td>
                </tr>
              )) : <tr><td colSpan="8" className="px-4 py-8 text-center text-gray-500">No bookings found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{editing ? 'Edit Booking' : 'New Booking'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client *</label>
                <select className="input-field" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} required>
                  <option value="">Select client</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Booking Date *</label>
                  <input type="date" className="input-field" value={form.bookingDate} onChange={(e) => setForm({ ...form, bookingDate: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reference</label>
                  <input type="text" className="input-field" value={form.bookingReference} onChange={(e) => setForm({ ...form, bookingReference: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount *</label>
                  <input type="number" step="0.01" className="input-field" value={form.bookingAmount} onChange={(e) => setForm({ ...form, bookingAmount: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Currency</label>
                  <select className="input-field" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                    {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Commission Rule</label>
                <select className="input-field" value={form.commissionRuleId} onChange={(e) => setForm({ ...form, commissionRuleId: e.target.value })}>
                  <option value="">None</option>
                  {rules.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.type === 'percentage' ? `${r.value}%` : `Fixed ${r.value}`})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Property</label>
                  <input type="text" className="input-field" value={form.propertyName} onChange={(e) => setForm({ ...form, propertyName: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Destination</label>
                  <input type="text" className="input-field" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Check-in</label>
                  <input type="date" className="input-field" value={form.checkInDate} onChange={(e) => setForm({ ...form, checkInDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Check-out</label>
                  <input type="date" className="input-field" value={form.checkOutDate} onChange={(e) => setForm({ ...form, checkOutDate: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea className="input-field" rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
