import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Download, Save, Search } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const GST_RATE = 0.10;

function PricePickerModal({ priceItems, onSelect, onClose }) {
  const [search, setSearch] = useState('');
  const filtered = priceItems.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.category.toLowerCase().includes(search.toLowerCase())
  );
  const grouped = {};
  filtered.forEach(i => { (grouped[i.category] = grouped[i.category] || []).push(i); });

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-lg max-h-[70vh] flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h3 className="font-semibold mb-2">Select from Price List</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input className="input pl-9" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} autoFocus />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat}>
              <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase bg-gray-50 sticky top-0">{cat}</div>
              {items.map(item => (
                <button
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="w-full text-left flex items-center justify-between px-4 py-3 hover:bg-gray-50 border-b border-gray-50 transition-colors"
                >
                  <div>
                    <div className="text-sm font-medium text-gray-900">{item.name}</div>
                    {item.description && <div className="text-xs text-gray-400">{item.description}</div>}
                  </div>
                  <div className="text-sm font-semibold text-gray-700 ml-4 shrink-0">
                    ${item.price.toFixed(2)}{item.unit ? ` / ${item.unit}` : ''}
                  </div>
                </button>
              ))}
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-center text-sm text-gray-400 py-8">No items match your search.</p>
          )}
        </div>
        <div className="p-4 border-t border-gray-200">
          <button className="btn-secondary w-full justify-center" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function QuoteBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEdit = !!id;

  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [priceItems, setPriceItems] = useState([]);
  const [settings, setSettings] = useState({});
  const [showPicker, setShowPicker] = useState(false);

  const [form, setForm] = useState({
    client_id: '',
    project_id: searchParams.get('project') || '',
    notes: '',
    gst_rate: GST_RATE,
    valid_days: 30,
    status: 'draft',
  });
  const [lineItems, setLineItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/clients').then(r => r.json()),
      fetch('/api/projects').then(r => r.json()),
      fetch('/api/prices').then(r => r.json()),
      fetch('/api/settings').then(r => r.json()),
    ]).then(([c, p, pi, s]) => {
      setClients(c);
      setProjects(p);
      setPriceItems(pi);
      setSettings(s);
    });
    if (isEdit) {
      fetch(`/api/quotes/${id}`).then(r => r.json()).then(q => {
        setForm({
          client_id: q.client_id || '',
          project_id: q.project_id || '',
          notes: q.notes || '',
          gst_rate: q.gst_rate,
          valid_days: q.valid_days,
          status: q.status,
        });
        setLineItems(q.items.map(i => ({
          id: Math.random().toString(36).slice(2),
          price_item_id: i.price_item_id,
          description: i.description,
          quantity: i.quantity,
          unit: i.unit || '',
          unit_price: i.unit_price,
        })));
      });
    }
  }, [id]);

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const addFromPriceList = (item) => {
    setLineItems(ls => [...ls, {
      id: Math.random().toString(36).slice(2),
      price_item_id: item.id,
      description: item.name,
      quantity: 1,
      unit: item.unit || '',
      unit_price: item.price,
    }]);
    setShowPicker(false);
  };

  const addBlank = () => {
    setLineItems(ls => [...ls, {
      id: Math.random().toString(36).slice(2),
      price_item_id: null,
      description: '',
      quantity: 1,
      unit: '',
      unit_price: 0,
    }]);
  };

  const updateItem = (id, k, v) => setLineItems(ls => ls.map(i => i.id === id ? { ...i, [k]: v } : i));
  const removeItem = (id) => setLineItems(ls => ls.filter(i => i.id !== id));

  const subtotal = lineItems.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const gstAmount = subtotal * form.gst_rate;
  const total = subtotal + gstAmount;

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        client_id: form.client_id || null,
        project_id: form.project_id || null,
        items: lineItems.map(i => ({
          price_item_id: i.price_item_id,
          description: i.description,
          quantity: parseFloat(i.quantity),
          unit: i.unit,
          unit_price: parseFloat(i.unit_price),
        }))
      };
      const method = isEdit ? 'PUT' : 'POST';
      const url = isEdit ? `/api/quotes/${id}` : '/api/quotes';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const quote = await res.json();
      if (!isEdit) navigate(`/quotes/${quote.id}/edit`, { replace: true });
    } finally {
      setSaving(false);
    }
  };

  const exportPdf = async () => {
    let quoteData = { quote_number: 'Q-DRAFT', ...form };
    if (isEdit) {
      const res = await fetch(`/api/quotes/${id}`);
      quoteData = await res.json();
    }
    const client = clients.find(c => String(c.id) === String(form.client_id));
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 20;

    // Header
    doc.setFillColor(21, 128, 61); // garden-700
    doc.rect(0, 0, pageW, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text(settings.business_name || 'My Gardening Business', margin, 18);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const bizLines = [settings.business_phone, settings.business_email, settings.business_abn ? `ABN: ${settings.business_abn}` : ''].filter(Boolean);
    doc.text(bizLines.join('  ·  '), margin, 28);

    // Quote number badge
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('QUOTE', pageW - margin, 15, { align: 'right' });
    doc.setFontSize(14);
    doc.text(quoteData.quote_number, pageW - margin, 23, { align: 'right' });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Date: ${new Date().toLocaleDateString('en-AU')}`, pageW - margin, 30, { align: 'right' });
    doc.text(`Valid: ${quoteData.valid_days || 30} days`, pageW - margin, 36, { align: 'right' });

    // Client info
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Quote For:', margin, 55);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    if (client) {
      doc.text(client.name, margin, 63);
      if (client.address) doc.text(client.address, margin, 70);
      if (client.email) doc.text(client.email, margin, 77);
      if (client.phone) doc.text(client.phone, margin, 84);
    } else {
      doc.text('(No client specified)', margin, 63);
    }

    // Line items table
    autoTable(doc, {
      startY: 95,
      head: [['Description', 'Qty', 'Unit', 'Unit Price', 'Total']],
      body: lineItems.map(i => [
        i.description,
        i.quantity,
        i.unit || '',
        `$${parseFloat(i.unit_price).toFixed(2)}`,
        `$${(i.quantity * i.unit_price).toFixed(2)}`
      ]),
      headStyles: { fillColor: [21, 128, 61], textColor: 255, fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 9, textColor: [30, 30, 30] },
      columnStyles: {
        0: { cellWidth: 80 },
        1: { halign: 'right', cellWidth: 18 },
        2: { cellWidth: 25 },
        3: { halign: 'right', cellWidth: 28 },
        4: { halign: 'right', cellWidth: 28 },
      },
      margin: { left: margin, right: margin },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    const finalY = doc.lastAutoTable.finalY + 8;

    // Totals
    const totalsX = pageW - margin - 60;
    const labelX = totalsX + 2;
    const valueX = pageW - margin;
    doc.setFontSize(9);
    doc.text('Subtotal:', labelX, finalY);
    doc.text(`$${subtotal.toFixed(2)}`, valueX, finalY, { align: 'right' });
    doc.text(`GST (${(form.gst_rate * 100).toFixed(0)}%):`, labelX, finalY + 7);
    doc.text(`$${gstAmount.toFixed(2)}`, valueX, finalY + 7, { align: 'right' });
    doc.setDrawColor(200);
    doc.line(totalsX, finalY + 10, pageW - margin, finalY + 10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('TOTAL:', labelX, finalY + 17);
    doc.text(`$${total.toFixed(2)}`, valueX, finalY + 17, { align: 'right' });

    // Notes & Terms
    if (quoteData.notes || settings.quote_terms) {
      const noteY = finalY + 30;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      if (quoteData.notes) {
        doc.setFont('helvetica', 'bold');
        doc.text('Notes:', margin, noteY);
        doc.setFont('helvetica', 'normal');
        doc.text(quoteData.notes, margin, noteY + 6);
      }
      if (settings.quote_terms) {
        const tY = quoteData.notes ? noteY + 18 : noteY;
        doc.setFont('helvetica', 'bold');
        doc.text('Terms & Conditions:', margin, tY);
        doc.setFont('helvetica', 'normal');
        const lines = doc.splitTextToSize(settings.quote_terms, pageW - 2 * margin);
        doc.text(lines, margin, tY + 6);
      }
    }

    doc.save(`${quoteData.quote_number}.pdf`);
  };

  const clientProjects = form.client_id
    ? projects.filter(p => String(p.client_id) === String(form.client_id))
    : projects;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <Link to="/quotes" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-3">
          <ArrowLeft className="w-4 h-4" /> Quotes
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Quote' : 'New Quote'}</h1>
      </div>

      {/* Client & Project */}
      <div className="card p-5 space-y-4">
        <h2 className="font-semibold text-gray-900">Quote Details</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Client</label>
            <select className="input" value={form.client_id} onChange={e => setF('client_id', e.target.value)}>
              <option value="">Select client…</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Project</label>
            <select className="input" value={form.project_id} onChange={e => setF('project_id', e.target.value)}>
              <option value="">Select project…</option>
              {clientProjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Valid for (days)</label>
            <input className="input" type="number" min="1" value={form.valid_days} onChange={e => setF('valid_days', parseInt(e.target.value))} />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={e => setF('status', e.target.value)}>
              {['draft', 'sent', 'accepted', 'rejected'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Notes / Scope of Work</label>
          <textarea className="input" rows={3} value={form.notes} onChange={e => setF('notes', e.target.value)} placeholder="Describe the scope of work or any specific notes for this quote…" />
        </div>
      </div>

      {/* Line items */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Line Items</h2>
          <div className="flex gap-2">
            <button className="btn-secondary text-xs" onClick={() => setShowPicker(true)}>
              <Search className="w-3.5 h-3.5" /> From Price List
            </button>
            <button className="btn-ghost text-xs" onClick={addBlank}>
              <Plus className="w-3.5 h-3.5" /> Add Custom
            </button>
          </div>
        </div>

        {lineItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No items yet. Add from your price list or create a custom item.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-left text-xs text-gray-500">
                  <th className="px-4 py-2 font-medium">Description</th>
                  <th className="px-2 py-2 font-medium w-20">Qty</th>
                  <th className="px-2 py-2 font-medium w-24">Unit</th>
                  <th className="px-2 py-2 font-medium w-28 text-right">Unit Price</th>
                  <th className="px-2 py-2 font-medium w-28 text-right">Total</th>
                  <th className="px-2 py-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {lineItems.map(item => (
                  <tr key={item.id}>
                    <td className="px-4 py-2">
                      <input
                        className="input"
                        value={item.description}
                        onChange={e => updateItem(item.id, 'description', e.target.value)}
                        placeholder="Description"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        className="input text-right"
                        type="number"
                        min="0"
                        step="0.5"
                        value={item.quantity}
                        onChange={e => updateItem(item.id, 'quantity', e.target.value)}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        className="input"
                        value={item.unit}
                        onChange={e => updateItem(item.id, 'unit', e.target.value)}
                        placeholder="hr"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                        <input
                          className="input pl-6 text-right"
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={e => updateItem(item.id, 'unit_price', e.target.value)}
                        />
                      </div>
                    </td>
                    <td className="px-2 py-2 text-right font-medium text-gray-900">
                      ${(item.quantity * item.unit_price).toFixed(2)}
                    </td>
                    <td className="px-2 py-2">
                      <button onClick={() => removeItem(item.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Totals */}
        {lineItems.length > 0 && (
          <div className="flex justify-end px-5 py-4 border-t border-gray-100 bg-gray-50">
            <div className="w-64 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>GST (10%)</span>
                <span>${gstAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg text-gray-900 pt-1 border-t border-gray-200">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 justify-end">
        <button className="btn-secondary" onClick={exportPdf} disabled={lineItems.length === 0}>
          <Download className="w-4 h-4" /> Export PDF
        </button>
        <button className="btn-primary" onClick={save} disabled={saving}>
          <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Quote'}
        </button>
      </div>

      {showPicker && (
        <PricePickerModal
          priceItems={priceItems}
          onSelect={addFromPriceList}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}
