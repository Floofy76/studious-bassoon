import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, FolderOpen, Receipt, Image, Mic, Pencil, Trash2, ChevronRight } from 'lucide-react';

const STATUSES = ['active', 'quoted', 'completed'];

function ProjectModal({ project, clients, onSave, onClose }) {
  const [form, setForm] = useState(project || { name: '', client_id: '', description: '', status: 'active' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim()) return;
    const method = project ? 'PUT' : 'POST';
    const url = project ? `/api/projects/${project.id}` : '/api/projects';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    onSave(await res.json());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-md p-6 space-y-4">
        <h2 className="text-lg font-semibold">{project ? 'Edit Project' : 'New Project'}</h2>
        <div>
          <label className="label">Project Name *</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Smith Front Garden Makeover" />
        </div>
        <div>
          <label className="label">Client</label>
          <select className="input" value={form.client_id || ''} onChange={e => set('client_id', e.target.value || null)}>
            <option value="">No client</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input" rows={3} value={form.description || ''} onChange={e => set('description', e.target.value)} />
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={form.status} onChange={e => set('status', e.target.value)}>
            {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState('');
  const [searchParams] = useSearchParams();

  useEffect(() => {
    Promise.all([
      fetch('/api/projects').then(r => r.json()),
      fetch('/api/clients').then(r => r.json()),
    ]).then(([p, c]) => { setProjects(p); setClients(c); });
    const cf = searchParams.get('client');
    if (cf) setFilter(cf);
  }, []);

  const handleSave = (saved) => {
    setProjects(ps => {
      const exists = ps.find(p => p.id === saved.id);
      return exists ? ps.map(p => p.id === saved.id ? { ...ps.find(x => x.id === saved.id), ...saved } : p) : [saved, ...ps];
    });
    fetch('/api/projects').then(r => r.json()).then(setProjects);
    setModal(null);
  };

  const remove = async (id) => {
    if (!confirm('Delete this project?')) return;
    await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    setProjects(ps => ps.filter(p => p.id !== id));
  };

  const statusBadge = (s) => {
    const map = { active: 'badge-green', completed: 'badge-blue', quoted: 'badge-yellow' };
    return <span className={map[s] || 'badge-gray'}>{s}</span>;
  };

  const filtered = filter ? projects.filter(p => String(p.client_id) === String(filter)) : projects;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
        <div className="flex gap-2">
          <select className="input w-auto" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All clients</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className="btn-primary" onClick={() => setModal('new')}>
            <Plus className="w-4 h-4" /> New Project
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <FolderOpen className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No projects</h3>
          <p className="text-sm text-gray-500 mb-4">Create a project to start capturing receipts, photos and notes.</p>
          <button className="btn-primary mx-auto" onClick={() => setModal('new')}>
            <Plus className="w-4 h-4" /> New Project
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(p => (
            <div key={p.id} className="card overflow-hidden hover:shadow-md transition-shadow">
              <Link to={`/projects/${p.id}`} className="block p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 leading-tight">{p.name}</h3>
                  {statusBadge(p.status)}
                </div>
                {p.client_name && <p className="text-sm text-gray-500 mb-3">{p.client_name}</p>}
                {p.description && <p className="text-sm text-gray-600 mb-3 line-clamp-2">{p.description}</p>}
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1"><Receipt className="w-3.5 h-3.5" />{p.receipt_count || 0}</span>
                  <span className="flex items-center gap-1"><Image className="w-3.5 h-3.5" />{p.image_count || 0}</span>
                  <span className="flex items-center gap-1"><Mic className="w-3.5 h-3.5" />{p.voice_count || 0}</span>
                  {p.total_receipts > 0 && (
                    <span className="ml-auto font-medium text-gray-700">${p.total_receipts.toFixed(2)}</span>
                  )}
                </div>
              </Link>
              <div className="flex border-t border-gray-100">
                <button
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs text-gray-500 hover:bg-gray-50 transition-colors"
                  onClick={() => setModal(p)}
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs text-red-500 hover:bg-red-50 transition-colors border-l border-gray-100"
                  onClick={() => remove(p.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
                <Link
                  to={`/projects/${p.id}`}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs text-garden-600 hover:bg-green-50 transition-colors border-l border-gray-100"
                >
                  Open <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <ProjectModal
          project={modal === 'new' ? null : modal}
          clients={clients}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
