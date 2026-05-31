import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, Pencil, Trash2, CheckCircle, XCircle, Send } from 'lucide-react';

const STATUS_OPTIONS = ['draft', 'sent', 'accepted', 'rejected'];

export default function Quotes() {
  const [quotes, setQuotes] = useState([]);

  useEffect(() => {
    fetch('/api/quotes').then(r => r.json()).then(setQuotes);
  }, []);

  const remove = async (id) => {
    if (!confirm('Delete this quote?')) return;
    await fetch(`/api/quotes/${id}`, { method: 'DELETE' });
    setQuotes(qs => qs.filter(q => q.id !== id));
  };

  const updateStatus = async (id, status) => {
    const res = await fetch(`/api/quotes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    const updated = await res.json();
    setQuotes(qs => qs.map(q => q.id === id ? { ...q, status: updated.status } : q));
  };

  const statusBadge = (s) => {
    const map = { draft: 'badge-gray', sent: 'badge-blue', accepted: 'badge-green', rejected: 'badge-red' };
    return <span className={map[s] || 'badge-gray'}>{s.charAt(0).toUpperCase() + s.slice(1)}</span>;
  };

  const total = quotes.filter(q => q.status === 'accepted').reduce((s, q) => s + (q.total || 0), 0);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quotes</h1>
          {total > 0 && <p className="text-sm text-green-700 mt-0.5">Accepted: <strong>${total.toFixed(2)}</strong></p>}
        </div>
        <Link to="/quotes/new" className="btn-primary">
          <Plus className="w-4 h-4" /> New Quote
        </Link>
      </div>

      {quotes.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No quotes yet</h3>
          <p className="text-sm text-gray-500 mb-4">Create a quote using your price list.</p>
          <Link to="/quotes/new" className="btn-primary inline-flex">
            <Plus className="w-4 h-4" /> New Quote
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-xs text-gray-500">
                <th className="px-5 py-3 font-medium">Quote #</th>
                <th className="px-3 py-3 font-medium">Client</th>
                <th className="px-3 py-3 font-medium hidden md:table-cell">Project</th>
                <th className="px-3 py-3 font-medium hidden md:table-cell">Date</th>
                <th className="px-3 py-3 font-medium text-right">Total (inc. GST)</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 w-32" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {quotes.map(q => (
                <tr key={q.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 font-medium text-gray-900">{q.quote_number}</td>
                  <td className="px-3 py-3 text-gray-700">{q.client_name || <span className="text-gray-400">—</span>}</td>
                  <td className="px-3 py-3 text-gray-500 hidden md:table-cell">{q.project_name || <span className="text-gray-400">—</span>}</td>
                  <td className="px-3 py-3 text-gray-400 hidden md:table-cell">{new Date(q.created_at).toLocaleDateString()}</td>
                  <td className="px-3 py-3 text-right font-semibold text-gray-900">${(q.total || 0).toFixed(2)}</td>
                  <td className="px-3 py-3">
                    <select
                      value={q.status}
                      onChange={e => updateStatus(q.id, e.target.value)}
                      className="text-xs border-none bg-transparent cursor-pointer focus:outline-none"
                    >
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex gap-1 justify-end">
                      <Link to={`/quotes/${q.id}/edit`} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></Link>
                      <button className="btn-ghost p-1.5 hover:text-red-500" onClick={() => remove(q.id)}><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
