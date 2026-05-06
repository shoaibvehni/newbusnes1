import { useState, useEffect, useCallback } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineDownload, HiOutlineEye } from 'react-icons/hi';
import { invoicesApi, clientsApi, bookingsApi } from '../services/api';
import { formatCurrency, formatDate, getStatusColor, CURRENCIES, INVOICE_STATUSES } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showView, setShowView] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const emptyForm = { clientId: '', issueDate: '', dueDate: '', currency: 'USD', taxRate: 0, notes: '', items: [{ description: '', quantity: 1, unitPrice: 0, bookingId: '' }] };
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    try {
      const [iRes, cRes, bRes] = await Promise.all([
        invoicesApi.getAll({ status: statusFilter || undefined, limit: 100 }),
        clientsApi.getAll({ limit: 100 }),
        bookingsApi.getAll({ limit: 100 }),
      ]);
      setInvoices(iRes.data.invoices);
      setClients(cRes.data.clients);
      setBookings(bRes.data.bookings);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, [statusFilter]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/filter change
  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await invoicesApi.create(form);
      toast.success('Invoice created');
      setShowModal(false); setForm(emptyForm); loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to create'); }
  };

  const handleView = async (id) => {
    try {
      const { data } = await invoicesApi.getById(id);
      setShowView(data);
    } catch { toast.error('Failed to load invoice'); }
  };

  const handleDownloadPdf = async (id) => {
    try {
      const { data } = await invoicesApi.downloadPdf(id);
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('PDF downloaded');
    } catch { toast.error('Failed to download PDF'); }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await invoicesApi.update(id, { status });
      toast.success('Status updated');
      loadData();
    } catch { toast.error('Failed to update'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this invoice?')) return;
    try { await invoicesApi.delete(id); toast.success('Deleted'); loadData(); }
    catch { toast.error('Failed to delete'); }
  };

  const addItem = () => setForm({ ...form, items: [...form.items, { description: '', quantity: 1, unitPrice: 0, bookingId: '' }] });
  const removeItem = (i) => setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) });
  const updateItem = (i, field, val) => {
    const items = [...form.items];
    items[i] = { ...items[i], [field]: val };
    setForm({ ...form, items });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Invoices</h1>
        <div className="flex gap-3">
          <select className="input-field w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {INVOICE_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button onClick={() => { setForm(emptyForm); setShowModal(true); }} className="btn-primary flex items-center gap-2">
            <HiOutlinePlus className="w-4 h-4" /> New Invoice
          </button>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="spinner" /></div> : (
        <div className="table-container">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Invoice #</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Client</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase hidden sm:table-cell">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {invoices.length > 0 ? invoices.map((inv) => (
                <tr key={inv.id} className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">{inv.invoice_number}</td>
                  <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{inv.client_name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{formatDate(inv.issue_date)}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white text-right">{formatCurrency(inv.total, inv.currency)}</td>
                  <td className="px-4 py-3 text-center">
                    <select className={`badge ${getStatusColor(inv.status)} cursor-pointer border-0`} value={inv.status}
                      onChange={(e) => handleStatusUpdate(inv.id, e.target.value)}>
                      {INVOICE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right space-x-1">
                    <button onClick={() => handleView(inv.id)} className="p-1 text-gray-400 hover:text-blue-600"><HiOutlineEye className="w-4 h-4" /></button>
                    <button onClick={() => handleDownloadPdf(inv.id)} className="p-1 text-gray-400 hover:text-green-600"><HiOutlineDownload className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(inv.id)} className="p-1 text-gray-400 hover:text-red-600"><HiOutlineTrash className="w-4 h-4" /></button>
                  </td>
                </tr>
              )) : <tr><td colSpan="6" className="px-4 py-8 text-center text-gray-500">No invoices found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Create Invoice</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client *</label>
                  <select className="input-field" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} required>
                    <option value="">Select client</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Currency</label>
                  <select className="input-field" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                    {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Issue Date *</label>
                  <input type="date" className="input-field" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Due Date</label>
                  <input type="date" className="input-field" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tax Rate (%)</label>
                  <input type="number" step="0.01" className="input-field" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Items</label>
                  <button type="button" onClick={addItem} className="text-blue-600 text-sm hover:text-blue-700">+ Add Item</button>
                </div>
                {form.items.map((item, i) => (
                  <div key={i} className="flex gap-2 mb-2 items-end">
                    <div className="flex-1">
                      <input type="text" className="input-field text-sm" placeholder="Description" value={item.description}
                        onChange={(e) => updateItem(i, 'description', e.target.value)} required />
                    </div>
                    <div className="w-36">
                      <select className="input-field text-sm" value={item.bookingId} onChange={(e) => updateItem(i, 'bookingId', e.target.value)}>
                        <option value="">No booking</option>
                        {bookings.map((b) => <option key={b.id} value={b.id}>{b.booking_reference || b.destination || b.id.slice(0, 8)}</option>)}
                      </select>
                    </div>
                    <div className="w-20">
                      <input type="number" className="input-field text-sm" placeholder="Qty" value={item.quantity}
                        onChange={(e) => updateItem(i, 'quantity', parseFloat(e.target.value) || 0)} required />
                    </div>
                    <div className="w-28">
                      <input type="number" step="0.01" className="input-field text-sm" placeholder="Price" value={item.unitPrice}
                        onChange={(e) => updateItem(i, 'unitPrice', parseFloat(e.target.value) || 0)} required />
                    </div>
                    <div className="w-24 text-sm font-medium text-gray-900 dark:text-white text-right py-2">
                      {formatCurrency(item.quantity * item.unitPrice, form.currency)}
                    </div>
                    {form.items.length > 1 && (
                      <button type="button" onClick={() => removeItem(i)} className="p-2 text-red-500 hover:text-red-600">
                        <HiOutlineTrash className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                <textarea className="input-field" rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showView && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowView(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{showView.invoice_number}</h2>
                <p className="text-sm text-gray-500">{showView.company_name}</p>
              </div>
              <span className={`badge ${getStatusColor(showView.status)}`}>{showView.status}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-xs text-gray-500 uppercase">Bill To</p>
                <p className="font-medium text-gray-900 dark:text-white">{showView.client_name}</p>
                <p className="text-sm text-gray-500">{showView.client_email}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Issue: {formatDate(showView.issue_date)}</p>
                <p className="text-sm text-gray-500">Due: {formatDate(showView.due_date)}</p>
              </div>
            </div>
            {showView.items && showView.items.length > 0 && (
              <table className="w-full mb-4">
                <thead>
                  <tr className="border-b dark:border-gray-700">
                    <th className="py-2 text-left text-xs text-gray-500">Description</th>
                    <th className="py-2 text-center text-xs text-gray-500">Qty</th>
                    <th className="py-2 text-right text-xs text-gray-500">Price</th>
                    <th className="py-2 text-right text-xs text-gray-500">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {showView.items.map((item, i) => (
                    <tr key={i} className="border-b dark:border-gray-700">
                      <td className="py-2 text-sm text-gray-900 dark:text-white">{item.description}</td>
                      <td className="py-2 text-sm text-center">{item.quantity}</td>
                      <td className="py-2 text-sm text-right">{formatCurrency(item.unit_price, showView.currency)}</td>
                      <td className="py-2 text-sm text-right font-medium">{formatCurrency(item.total, showView.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="text-right space-y-1">
              <p className="text-sm text-gray-500">Subtotal: {formatCurrency(showView.subtotal, showView.currency)}</p>
              <p className="text-sm text-gray-500">Tax ({showView.tax_rate}%): {formatCurrency(showView.tax_amount, showView.currency)}</p>
              <p className="text-lg font-bold text-blue-600">Total: {formatCurrency(showView.total, showView.currency)}</p>
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <button onClick={() => handleDownloadPdf(showView.id)} className="btn-success flex items-center gap-2">
                <HiOutlineDownload className="w-4 h-4" /> Download PDF
              </button>
              <button onClick={() => setShowView(null)} className="btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
