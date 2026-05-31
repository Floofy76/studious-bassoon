import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Users, Phone, Mail, MapPin } from 'lucide-react';

function ClientModal({ client, onSave, onClose }) {
  const [form, setForm] = useState(client || { name: '', email: '', phone: '', address: '', notes: '' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim()) return;
    const method = client ? 'PUT' : 'POST';
    const url = client ? `/api/clients/${client.id}` : '/api/clients';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    onSave(await res.json());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-md p-6 space-y-4">
        <h2 className="text-lg font-semibold">{client ? 'Edit Client' : 'New Client'}</h2>
        <div>
          <label className="label">Name *</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Client name" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" value={form.address} onChange={e => set('address', e.target.value)} />
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="input" rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [modal, setModal] = useState(null); // null | 'new' | client object

  useEffect(() => {
    fetch('/api/clients').then(r => r.json()).then(setClients);
  }, []);

  const handleSave = (saved) => {
    setClients(cs => {
      const exists = cs.find(c => c.id === saved.id);
      return exists ? cs.map(c => c.id === saved.id ? saved : c) : [saved, ...cs];
    });
    setModal(null);
  };

  const remove = async (id) => {
    if (!confirm('Delete this client? Their projects will remain.')) return;
    await fetch(`/api/clients/${id}`, { method: 'DELETE' });
    setClients(cs => cs.filter(c => c.id !== id));
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
        <button className="btn-primary" onClick={() => setModal('new')}>
          <Plus className="w-4 h-4" /> Add Client
        </button>
      </div>

      {clients.length === 0 ? (
        <div className="card p-12 text-center">
          <Users className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No clients yet</h3>
          <p className="text-sm text-gray-500 mb-4">Add your first client to get started.</p>
          <button className="btn-primary mx-auto" onClick={() => setModal('new')}>
            <Plus className="w-4 h-4" /> Add Client
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clients.map(c => (
            <div key={c.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{c.name}</h3>
                  <span className="text-xs text-gray-500">{c.project_count || 0} project{c.project_count !== 1 ? 's' : ''}</span>
                </div>
                <div className="flex gap-1">
                  <button className="btn-ghost p-1.5" onClick={() => setModal(c)}><Pencil className="w-3.5 h-3.5" /></button>
                  <button className="btn-ghost p-1.5 hover:text-red-500" onClick={() => remove(c.id)}><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="space-y-1.5 text-sm text-gray-600">
                {c.email && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-gray-400" />{c.email}</div>}
                {c.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-gray-400" />{c.phone}</div>}
                {c.address && <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-gray-400" />{c.address}</div>}
              </div>
              <Link to={`/projects?client=${c.id}`} className="text-xs text-garden-600 hover:text-garden-700 font-medium">
                View projects →
              </Link>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <ClientModal
          client={modal === 'new' ? null : modal}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
