import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Receipt, Image, Mic, FileText, Pencil, Trash2, Download, DollarSign, Plus } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import VoiceRecorder from '../components/VoiceRecorder';

const TABS = [
  { id: 'receipts', label: 'Receipts', icon: Receipt },
  { id: 'images', label: 'Photos', icon: Image },
  { id: 'voice', label: 'Voice Notes', icon: Mic },
];

function EditFileModal({ file, onSave, onClose }) {
  const [desc, setDesc] = useState(file.description || '');
  const [amount, setAmount] = useState(file.amount != null ? String(file.amount) : '');

  const save = async () => {
    const res = await fetch(`/api/files/${file.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: desc, amount: amount || null })
    });
    onSave(await res.json());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-sm p-6 space-y-4">
        <h3 className="font-semibold">Edit Details</h3>
        <div>
          <label className="label">Description</label>
          <input className="input" value={desc} onChange={e => setDesc(e.target.value)} />
        </div>
        {file.type === 'receipt' && (
          <div>
            <label className="label">Amount ($)</label>
            <input className="input" type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}

function ReceiptCard({ file, onDelete, onEdit }) {
  const ext = file.filename.split('.').pop().toLowerCase();
  const isImage = ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(ext);
  const isPdf = ext === 'pdf';

  return (
    <div className="card flex flex-col overflow-hidden">
      {isImage && (
        <a href={`/uploads/${file.filename}`} target="_blank" rel="noreferrer">
          <img src={`/uploads/${file.filename}`} alt={file.original_name} className="w-full h-36 object-cover" />
        </a>
      )}
      {isPdf && (
        <a href={`/uploads/${file.filename}`} target="_blank" rel="noreferrer" className="flex items-center justify-center h-36 bg-red-50 text-red-400">
          <FileText className="w-12 h-12" />
        </a>
      )}
      <div className="p-3 flex-1 flex flex-col gap-2">
        <div className="text-xs text-gray-500 truncate">{file.original_name}</div>
        {file.description && <div className="text-sm text-gray-700 font-medium">{file.description}</div>}
        {file.amount != null && (
          <div className="flex items-center gap-1 text-green-700 font-semibold">
            <DollarSign className="w-3.5 h-3.5" />{file.amount.toFixed(2)}
          </div>
        )}
        <div className="text-xs text-gray-400">{new Date(file.created_at).toLocaleDateString()}</div>
        <div className="flex gap-1 mt-auto pt-1">
          <a href={`/uploads/${file.filename}`} download={file.original_name} className="btn-ghost p-1.5 text-xs flex items-center gap-1">
            <Download className="w-3.5 h-3.5" />
          </a>
          <button className="btn-ghost p-1.5" onClick={() => onEdit(file)}><Pencil className="w-3.5 h-3.5" /></button>
          <button className="btn-ghost p-1.5 hover:text-red-500" onClick={() => onDelete(file.id)}><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>
  );
}

function PhotoCard({ file, onDelete }) {
  return (
    <div className="card overflow-hidden group relative">
      <a href={`/uploads/${file.filename}`} target="_blank" rel="noreferrer">
        <img src={`/uploads/${file.filename}`} alt={file.description || file.original_name} className="w-full h-44 object-cover" />
      </a>
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
      <div className="absolute bottom-0 left-0 right-0 p-2 translate-y-full group-hover:translate-y-0 transition-transform bg-gradient-to-t from-black/70 to-transparent">
        <div className="flex items-center justify-between">
          <span className="text-xs text-white truncate">{file.description || file.original_name}</span>
          <button onClick={() => onDelete(file.id)} className="p-1 text-white/80 hover:text-red-400 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function VoiceCard({ file, onDelete, onEdit }) {
  return (
    <div className="card p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="text-sm font-medium text-gray-900">{file.description || 'Voice note'}</div>
          <div className="text-xs text-gray-400">{new Date(file.created_at).toLocaleDateString()} · {file.original_name}</div>
        </div>
        <div className="flex gap-1 shrink-0">
          <button className="btn-ghost p-1.5" onClick={() => onEdit(file)}><Pencil className="w-3.5 h-3.5" /></button>
          <button className="btn-ghost p-1.5 hover:text-red-500" onClick={() => onDelete(file.id)}><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>
      <audio controls src={`/uploads/${file.filename}`} className="w-full h-8" />
    </div>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [tab, setTab] = useState('receipts');
  const [editFile, setEditFile] = useState(null);
  const [showUpload, setShowUpload] = useState(false);

  const load = () => {
    Promise.all([
      fetch(`/api/projects/${id}`).then(r => r.json()),
      fetch(`/api/files?project_id=${id}`).then(r => r.json()),
    ]).then(([p, f]) => { setProject(p); setFiles(f); });
  };

  useEffect(load, [id]);

  const deleteFile = async (fid) => {
    if (!confirm('Delete this file?')) return;
    await fetch(`/api/files/${fid}`, { method: 'DELETE' });
    setFiles(fs => fs.filter(f => f.id !== fid));
  };

  const handleEdit = (updated) => {
    setFiles(fs => fs.map(f => f.id === updated.id ? updated : f));
    setEditFile(null);
  };

  const tabFiles = files.filter(f => {
    if (tab === 'receipts') return f.type === 'receipt';
    if (tab === 'images') return f.type === 'image';
    if (tab === 'voice') return f.type === 'voice';
    return false;
  });

  const receiptTotal = files.filter(f => f.type === 'receipt').reduce((s, f) => s + (f.amount || 0), 0);

  if (!project) return (
    <div className="p-6 flex items-center justify-center text-gray-400">Loading…</div>
  );

  const statusBadge = (s) => {
    const map = { active: 'badge-green', completed: 'badge-blue', quoted: 'badge-yellow' };
    return <span className={map[s] || 'badge-gray'}>{s}</span>;
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-3">
          <ArrowLeft className="w-4 h-4" /> Projects
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
              {statusBadge(project.status)}
            </div>
            {project.client_name && (
              <p className="text-sm text-gray-500 mt-1">{project.client_name} {project.client_phone ? `· ${project.client_phone}` : ''}</p>
            )}
            {project.description && <p className="text-sm text-gray-600 mt-1">{project.description}</p>}
          </div>
          <div className="flex gap-2">
            {receiptTotal > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-semibold">
                <Receipt className="w-4 h-4" /> ${receiptTotal.toFixed(2)} receipts
              </div>
            )}
            <Link to={`/quotes/new?project=${id}`} className="btn-secondary">
              <FileText className="w-4 h-4" /> Quote
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1">
          {TABS.map(({ id: tid, label, icon: Icon }) => {
            const count = files.filter(f => {
              if (tid === 'receipts') return f.type === 'receipt';
              if (tid === 'images') return f.type === 'image';
              if (tid === 'voice') return f.type === 'voice';
              return false;
            }).length;
            return (
              <button
                key={tid}
                onClick={() => { setTab(tid); setShowUpload(false); }}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  tab === tid
                    ? 'border-garden-600 text-garden-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
                {count > 0 && (
                  <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">{count}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Upload section */}
      <div className="card p-4">
        <button
          className="flex items-center gap-2 text-sm font-medium text-garden-700 mb-3"
          onClick={() => setShowUpload(!showUpload)}
        >
          <Plus className="w-4 h-4" />
          {tab === 'receipts' ? 'Add Receipt' : tab === 'images' ? 'Add Photo' : 'Record Voice Note'}
        </button>

        {showUpload && tab !== 'voice' && (
          <FileUpload
            projectId={id}
            type={tab === 'receipts' ? 'receipt' : 'image'}
            accept={tab === 'receipts' ? '.jpg,.jpeg,.png,.pdf' : '.jpg,.jpeg,.png,.webp,.heic'}
            onUploaded={(f) => { setFiles(fs => [f, ...fs]); }}
          />
        )}
        {showUpload && tab === 'voice' && (
          <VoiceRecorder
            projectId={id}
            onUploaded={(f) => { setFiles(fs => [f, ...fs]); setShowUpload(false); }}
          />
        )}
      </div>

      {/* File grid */}
      {tabFiles.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          {tab === 'receipts' && 'No receipts uploaded yet'}
          {tab === 'images' && 'No photos uploaded yet'}
          {tab === 'voice' && 'No voice recordings yet'}
        </div>
      ) : (
        <>
          {tab === 'receipts' && (
            <>
              {receiptTotal > 0 && (
                <div className="flex items-center justify-between px-4 py-3 bg-green-50 rounded-xl border border-green-200">
                  <span className="text-sm font-medium text-green-800">Total receipts</span>
                  <span className="text-lg font-bold text-green-800">${receiptTotal.toFixed(2)}</span>
                </div>
              )}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {tabFiles.map(f => (
                  <ReceiptCard key={f.id} file={f} onDelete={deleteFile} onEdit={setEditFile} />
                ))}
              </div>
            </>
          )}
          {tab === 'images' && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {tabFiles.map(f => (
                <PhotoCard key={f.id} file={f} onDelete={deleteFile} />
              ))}
            </div>
          )}
          {tab === 'voice' && (
            <div className="space-y-3">
              {tabFiles.map(f => (
                <VoiceCard key={f.id} file={f} onDelete={deleteFile} onEdit={setEditFile} />
              ))}
            </div>
          )}
        </>
      )}

      {editFile && <EditFileModal file={editFile} onSave={handleEdit} onClose={() => setEditFile(null)} />}
    </div>
  );
}
