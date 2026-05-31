import { useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertCircle } from 'lucide-react';

export default function FileUpload({ projectId, type, onUploaded, accept }) {
  const [dragging, setDragging] = useState(false);
  const [uploads, setUploads] = useState([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const inputRef = useRef(null);

  const uploadFile = async (file) => {
    const id = Math.random().toString(36).slice(2);
    setUploads(u => [...u, { id, name: file.name, status: 'uploading' }]);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('type', type);
    fd.append('project_id', projectId);
    if (description) fd.append('description', description);
    if (type === 'receipt' && amount) fd.append('amount', amount);

    try {
      const res = await fetch('/api/files/upload', { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setUploads(u => u.map(x => x.id === id ? { ...x, status: 'done' } : x));
      onUploaded && onUploaded(data);
      setTimeout(() => setUploads(u => u.filter(x => x.id !== id)), 2000);
    } catch {
      setUploads(u => u.map(x => x.id === id ? { ...x, status: 'error' } : x));
    }
  };

  const handleFiles = (files) => {
    Array.from(files).forEach(uploadFile);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-3">
      {type === 'receipt' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Description</label>
            <input className="input" placeholder="e.g. Mulch from Bunnings" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          <div>
            <label className="label">Amount ($)</label>
            <input className="input" type="number" step="0.01" min="0" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
          </div>
        </div>
      )}

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          dragging ? 'border-garden-500 bg-garden-50' : 'border-gray-300 hover:border-garden-400 hover:bg-gray-50'
        }`}
      >
        <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm text-gray-600">
          <span className="font-medium text-garden-600">Click to upload</span> or drag and drop
        </p>
        <p className="text-xs text-gray-400 mt-1">
          {type === 'receipt' ? 'PNG, JPG, PDF' : type === 'image' ? 'PNG, JPG, HEIC, WebP' : 'MP3, WAV, M4A, WebM'}
        </p>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple
          accept={accept}
          onChange={e => handleFiles(e.target.files)}
        />
      </div>

      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map(u => (
            <div key={u.id} className="flex items-center gap-3 px-3 py-2 bg-gray-50 rounded-lg text-sm">
              {u.status === 'uploading' && (
                <div className="w-4 h-4 border-2 border-garden-500 border-t-transparent rounded-full animate-spin" />
              )}
              {u.status === 'done' && <CheckCircle className="w-4 h-4 text-green-500" />}
              {u.status === 'error' && <AlertCircle className="w-4 h-4 text-red-500" />}
              <span className="flex-1 truncate text-gray-700">{u.name}</span>
              <span className={`text-xs ${u.status === 'error' ? 'text-red-500' : 'text-gray-400'}`}>
                {u.status === 'uploading' ? 'Uploading…' : u.status === 'done' ? 'Done' : 'Failed'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
