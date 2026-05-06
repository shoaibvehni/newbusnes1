import { useState, useEffect, useRef, useCallback } from 'react';
import { HiOutlineUpload, HiOutlineDocumentText, HiOutlineCheckCircle, HiOutlineExclamationCircle } from 'react-icons/hi';
import { uploadApi } from '../services/api';
import { formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function Upload() {
  const [file, setFile] = useState(null);
  const [type, setType] = useState('bookings');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const fileRef = useRef(null);

  const loadHistory = useCallback(async () => {
    try {
      const { data } = await uploadApi.getHistory();
      setHistory(data);
    } catch { /* silently ignore history load failures */ }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
  useEffect(() => { loadHistory(); }, [loadHistory]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a file');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    setUploading(true);
    setResult(null);
    try {
      const { data } = await uploadApi.uploadFile(formData);
      setResult(data);
      toast.success(`Imported ${data.successfulRows} of ${data.totalRows} rows`);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Upload Data</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Import CSV/Excel</h2>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data Type</label>
              <select className="input-field" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="bookings">Bookings</option>
                <option value="expenses">Expenses</option>
              </select>
            </div>

            <div
              className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <HiOutlineUpload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {file ? file.name : 'Click to select or drag a CSV/Excel file'}
              </p>
              <p className="text-xs text-gray-400 mt-1">Supports .csv, .xlsx, .xls</p>
              <input ref={fileRef} type="file" className="hidden" accept=".csv,.xlsx,.xls"
                onChange={(e) => setFile(e.target.files[0])} />
            </div>

            <button type="submit" className="btn-primary w-full" disabled={!file || uploading}>
              {uploading ? <span className="flex items-center justify-center gap-2"><span className="spinner" /> Processing...</span> : 'Upload & Process'}
            </button>
          </form>

          {result && (
            <div className={`mt-4 p-4 rounded-lg ${result.failedRows > 0 ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-emerald-50 dark:bg-emerald-900/20'}`}>
              <div className="flex items-center gap-2 mb-2">
                {result.failedRows > 0 ? (
                  <HiOutlineExclamationCircle className="w-5 h-5 text-amber-600" />
                ) : (
                  <HiOutlineCheckCircle className="w-5 h-5 text-emerald-600" />
                )}
                <span className="font-medium text-gray-900 dark:text-white">Import Results</span>
              </div>
              <div className="text-sm space-y-1">
                <p className="text-gray-600 dark:text-gray-400">Total rows: {result.totalRows}</p>
                <p className="text-emerald-600">Successful: {result.successfulRows}</p>
                {result.failedRows > 0 && (
                  <>
                    <p className="text-red-600">Failed: {result.failedRows}</p>
                    <div className="mt-2 max-h-40 overflow-y-auto">
                      {result.errors.map((err, i) => (
                        <p key={i} className="text-xs text-red-500">Row {err.row}: {err.field ? `${err.field} - ` : ''}{err.message}</p>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Required Format</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Bookings CSV</h3>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-xs font-mono overflow-x-auto">
                  <p>client_name,booking_date,booking_amount,currency,booking_reference,destination,property_name,check_in_date,check_out_date,status</p>
                  <p className="text-gray-500">John Smith,2024-07-01,4500,USD,BK-001,Maldives,Ocean Villa,2024-07-10,2024-07-17,confirmed</p>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Expenses CSV</h3>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-xs font-mono overflow-x-auto">
                  <p>category,description,amount,currency,expense_date,notes</p>
                  <p className="text-gray-500">hotel,Resort advance payment,2000,USD,2024-07-01,For client booking</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upload History</h2>
            {history.length > 0 ? (
              <div className="space-y-2">
                {history.slice(0, 10).map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <HiOutlineDocumentText className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{h.file_name}</p>
                        <p className="text-xs text-gray-500">{formatDate(h.created_at)} - {h.file_type}</p>
                      </div>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-emerald-600">{h.successful_rows}/{h.total_rows}</p>
                      <span className={`badge ${h.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{h.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-gray-500 text-center py-4">No uploads yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
