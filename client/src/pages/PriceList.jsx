import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';

const CATEGORIES = ['Labour', 'Materials', 'Equipment', 'Other'];

function PriceModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || { category: 'Labour', name: '', unit: 'per hour', price: '', description: '' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim() || !form.price) return;
    const method = item ? 'PUT' : 'POST';
    const url = item ? `/api/prices/${item.id}` : '/api/prices';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    onSave(await res.json());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-md p-6 space-y-4">
        <h2 className="text-lg font-semibold">{item ? 'Edit Price Item' : 'New Price Item'}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Unit</label>
            <input className="input" value={form.unit || ''} onChange={e => set('unit', e.target.value)} placeholder="per hour" />
          </div>
        </div>
        <div>
          <label className="label">Name *</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Lawn Mowing" />
        </div>
        <div>
          <label className="label">Price ($) *</label>
          <input className="input" type="number" step="0.01" min="0" value={form.price} onChange={e => set('price', e.target.value)} placeholder="0.00" />
        </div>
        <div>
          <label className="label">Description</label>
          <input className="input" value={form.description || ''} onChange={e => set('description', e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}

export default function PriceList() {
  const [items, setItems] = useState([]);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/prices').then(r => r.json()).then(setItems);
  }, []);

  const handleSave = (saved) => {
    setItems(is => {
      const exists = is.find(i => i.id === saved.id);
      return exists ? is.map(i => i.id === saved.id ? saved : i) : [...is, saved].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    });
    setModal(null);
  };

  const remove = async (id) => {
    if (!confirm('Remove this item from the price list?')) return;
    await fetch(`/api/prices/${id}`, { method: 'DELETE' });
    setItems(is => is.filter(i => i.id !== id));
  };

  const filtered = items.filter(i =>
    search === '' || i.name.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase())
  );

  const grouped = CATEGORIES.reduce((acc, cat) => {
    const catItems = filtered.filter(i => i.category === cat);
    if (catItems.length) acc[cat] = catItems;
    return acc;
  }, {});
  const otherItems = filtered.filter(i => !CATEGORIES.slice(0, -1).includes(i.category));
  if (otherItems.length) grouped['Other'] = otherItems;

  const catColors = {
    Labour: 'bg-blue-100 text-blue-700',
    Materials: 'bg-green-100 text-green-700',
    Equipment: 'bg-orange-100 text-orange-700',
    Other: 'bg-gray-100 text-gray-700',
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Price List</h1>
        <div className="flex gap-2">
          <input className="input w-56" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
          <button className="btn-primary" onClick={() => setModal('new')}>
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <Tag className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <h3 className="text-lg font-medium text-gray-900">No items</h3>
          <p className="text-sm text-gray-500 mt-1 mb-4">Add your services and materials to build quotes quickly.</p>
          <button className="btn-primary mx-auto" onClick={() => setModal('new')}>
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([cat, catItems]) => (
            <div key={cat} className="card overflow-hidden">
              <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <span className={`font-semibold text-sm px-3 py-1 rounded-full ${catColors[cat] || catColors.Other}`}>
                  {cat}
                </span>
                <span className="text-xs text-gray-400">{catItems.length} items</span>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                    <th className="px-5 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Unit</th>
                    <th className="px-3 py-2 font-medium text-right">Price</th>
                    <th className="px-3 py-2 w-20" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {catItems.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="font-medium text-gray-900">{item.name}</div>
                        {item.description && <div className="text-xs text-gray-400">{item.description}</div>}
                      </td>
                      <td className="px-3 py-3 text-gray-500">{item.unit || '—'}</td>
                      <td className="px-3 py-3 text-right font-semibold text-gray-900">${item.price.toFixed(2)}</td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1 justify-end">
                          <button className="btn-ghost p-1.5" onClick={() => setModal(item)}><Pencil className="w-3.5 h-3.5" /></button>
                          <button className="btn-ghost p-1.5 hover:text-red-500" onClick={() => remove(item.id)}><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <PriceModal
          item={modal === 'new' ? null : modal}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
