import { useEffect, useState } from 'react';
import { Save, CheckCircle } from 'lucide-react';

export default function Settings() {
  const [form, setForm] = useState({
    business_name: '',
    business_phone: '',
    business_email: '',
    business_address: '',
    business_abn: '',
    quote_terms: '',
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(s => setForm(f => ({ ...f, ...s })));
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Business Details</h2>
        <p className="text-sm text-gray-500">This information appears on your PDF quotes.</p>
        <div>
          <label className="label">Business Name</label>
          <input className="input" value={form.business_name} onChange={e => set('business_name', e.target.value)} placeholder="My Gardening Business" />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.business_phone} onChange={e => set('business_phone', e.target.value)} placeholder="04xx xxx xxx" />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={form.business_email} onChange={e => set('business_email', e.target.value)} placeholder="you@example.com" />
          </div>
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" value={form.business_address} onChange={e => set('business_address', e.target.value)} placeholder="123 Garden St, Suburb VIC 3000" />
        </div>
        <div>
          <label className="label">ABN</label>
          <input className="input" value={form.business_abn} onChange={e => set('business_abn', e.target.value)} placeholder="12 345 678 901" />
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Quote Terms</h2>
        <p className="text-sm text-gray-500">Default terms and conditions printed at the bottom of every quote.</p>
        <textarea
          className="input"
          rows={5}
          value={form.quote_terms}
          onChange={e => set('quote_terms', e.target.value)}
          placeholder="e.g. Quote valid for 30 days. 50% deposit required to commence work…"
        />
      </div>

      <div className="flex justify-end">
        <button className="btn-primary" onClick={save}>
          {saved ? <><CheckCircle className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save Settings</>}
        </button>
      </div>
    </div>
  );
}
