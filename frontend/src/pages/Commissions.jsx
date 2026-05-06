import { useState, useEffect, useCallback } from 'react';
import { HiOutlinePlus, HiOutlineCalculator } from 'react-icons/hi';
import { commissionsApi, clientsApi } from '../services/api';
import { formatCurrency } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Commissions() {
  const [rules, setRules] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [editing, setEditing] = useState(null);
  const emptyForm = { clientId: '', name: '', type: 'percentage', value: '', description: '', isDefault: false };
  const [form, setForm] = useState(emptyForm);
  const [calcForm, setCalcForm] = useState({ bookingAmount: '', ruleId: '', clientId: '' });
  const [calcResult, setCalcResult] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [rRes, cRes] = await Promise.all([commissionsApi.getRules(), clientsApi.getAll({ limit: 100 })]);
      setRules(rRes.data);
      setClients(cRes.data.clients);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await commissionsApi.updateRule(editing, form);
        toast.success('Rule updated');
      } else {
        await commissionsApi.createRule(form);
        toast.success('Rule created');
      }
      setShowModal(false); setEditing(null); setForm(emptyForm); loadData();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
  };

  const handleEdit = (r) => {
    setEditing(r.id);
    setForm({ clientId: r.client_id || '', name: r.name, type: r.type, value: r.value, description: r.description || '', isDefault: r.is_default });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this rule?')) return;
    try { await commissionsApi.deleteRule(id); toast.success('Deleted'); loadData(); }
    catch { toast.error('Failed to delete'); }
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await commissionsApi.calculate(calcForm);
      setCalcResult(data);
    } catch (err) { toast.error(err.response?.data?.error || 'Calculation failed'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Commission Rules</h1>
        <div className="flex gap-3">
          <button onClick={() => setShowCalc(true)} className="btn-secondary flex items-center gap-2">
            <HiOutlineCalculator className="w-4 h-4" /> Calculator
          </button>
          <button onClick={() => { setEditing(null); setForm(emptyForm); setShowModal(true); }} className="btn-primary flex items-center gap-2">
            <HiOutlinePlus className="w-4 h-4" /> Add Rule
          </button>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-12"><div className="spinner" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rules.length > 0 ? rules.map((r) => (
            <div key={r.id} className="card relative">
              {r.is_default && <span className="absolute top-3 right-3 badge badge-success">Default</span>}
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{r.name}</h3>
              <div className="space-y-2 text-sm">
                <p className="text-gray-500 dark:text-gray-400">
                  Type: <span className="font-medium text-gray-900 dark:text-white capitalize">{r.type}</span>
                </p>
                <p className="text-gray-500 dark:text-gray-400">
                  Value: <span className="font-medium text-blue-600">{r.type === 'percentage' ? `${r.value}%` : formatCurrency(r.value)}</span>
                </p>
                {r.client_name && <p className="text-gray-500 dark:text-gray-400">Client: <span className="font-medium text-gray-900 dark:text-white">{r.client_name}</span></p>}
                {r.description && <p className="text-gray-500 dark:text-gray-400">{r.description}</p>}
              </div>
              <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button onClick={() => handleEdit(r)} className="btn-secondary text-sm py-1 px-3">Edit</button>
                <button onClick={() => handleDelete(r.id)} className="btn-danger text-sm py-1 px-3">Delete</button>
              </div>
            </div>
          )) : <div className="col-span-full text-center text-gray-500 py-8">No commission rules yet</div>}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{editing ? 'Edit Rule' : 'New Commission Rule'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name *</label>
                <input type="text" className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type *</label>
                  <select className="input-field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Value *</label>
                  <input type="number" step="0.01" className="input-field" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client (optional)</label>
                <select className="input-field" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                  <option value="">All clients (general rule)</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea className="input-field" rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="rounded" />
                Set as default rule
              </label>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCalc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCalc(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Commission Calculator</h2>
            <form onSubmit={handleCalculate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Booking Amount *</label>
                <input type="number" step="0.01" className="input-field" value={calcForm.bookingAmount} onChange={(e) => setCalcForm({ ...calcForm, bookingAmount: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rule (or select client)</label>
                <select className="input-field" value={calcForm.ruleId} onChange={(e) => setCalcForm({ ...calcForm, ruleId: e.target.value })}>
                  <option value="">Auto-detect</option>
                  {rules.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client</label>
                <select className="input-field" value={calcForm.clientId} onChange={(e) => setCalcForm({ ...calcForm, clientId: e.target.value })}>
                  <option value="">None</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <button type="submit" className="btn-primary w-full">Calculate</button>
            </form>
            {calcResult && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400">Rule: <strong>{calcResult.rule.name}</strong> ({calcResult.rule.type === 'percentage' ? `${calcResult.rule.value}%` : `Fixed ${calcResult.rule.value}`})</p>
                <p className="text-lg font-bold text-blue-600 mt-1">Commission: {formatCurrency(calcResult.commissionAmount)}</p>
              </div>
            )}
            <button onClick={() => { setShowCalc(false); setCalcResult(null); }} className="btn-secondary w-full mt-4">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
