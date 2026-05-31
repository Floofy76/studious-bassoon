import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Upload, Play, Pause, Trash2 } from 'lucide-react';

export default function VoiceRecorder({ projectId, onUploaded }) {
  const [state, setState] = useState('idle'); // idle | recording | recorded | uploading
  const [duration, setDuration] = useState(0);
  const [blob, setBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => () => {
    clearInterval(timerRef.current);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const b = new Blob(chunksRef.current, { type: 'audio/webm' });
        setBlob(b);
        setAudioUrl(URL.createObjectURL(b));
        setState('recorded');
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start(100);
      mediaRef.current = mr;
      setDuration(0);
      setState('recording');
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } catch {
      setError('Microphone access denied. Please allow microphone access.');
    }
  };

  const stopRecording = () => {
    clearInterval(timerRef.current);
    mediaRef.current?.stop();
  };

  const discard = () => {
    setBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setDuration(0);
    setDescription('');
    setState('idle');
    setPlaying(false);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play();
      setPlaying(true);
    }
  };

  const upload = async () => {
    if (!blob) return;
    setState('uploading');
    const fd = new FormData();
    fd.append('file', blob, `recording-${Date.now()}.webm`);
    fd.append('type', 'voice');
    fd.append('project_id', projectId);
    if (description) fd.append('description', description);
    try {
      const res = await fetch('/api/files/upload', { method: 'POST', body: fd });
      if (!res.ok) throw new Error();
      const data = await res.json();
      onUploaded && onUploaded(data);
      discard();
    } catch {
      setError('Upload failed. Please try again.');
      setState('recorded');
    }
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}

      {state === 'idle' && (
        <button onClick={startRecording} className="btn-primary w-full justify-center py-4">
          <Mic className="w-5 h-5" /> Start Recording
        </button>
      )}

      {state === 'recording' && (
        <div className="flex flex-col items-center gap-4 py-6 bg-red-50 rounded-xl border-2 border-red-200">
          <div className="flex items-center gap-2 text-red-600">
            <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
            <span className="font-mono text-2xl font-bold">{fmt(duration)}</span>
          </div>
          <p className="text-sm text-red-600">Recording…</p>
          <button onClick={stopRecording} className="btn bg-red-600 text-white hover:bg-red-700 focus:ring-red-500">
            <Square className="w-4 h-4" /> Stop Recording
          </button>
        </div>
      )}

      {state === 'recorded' && (
        <div className="space-y-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
          <div className="flex items-center gap-3">
            <button onClick={togglePlay} className="btn-secondary p-2">
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <div className="flex-1">
              <div className="text-sm font-medium text-gray-700">Recording – {fmt(duration)}</div>
              <div className="text-xs text-gray-500">Ready to save</div>
            </div>
            <button onClick={discard} className="text-gray-400 hover:text-red-500 transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <audio ref={audioRef} src={audioUrl} onEnded={() => setPlaying(false)} className="hidden" />
          <div>
            <label className="label">Note (optional)</label>
            <input className="input" placeholder="e.g. Client instructions for front garden" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          <button onClick={upload} className="btn-primary w-full justify-center">
            <Upload className="w-4 h-4" /> Save Recording
          </button>
        </div>
      )}

      {state === 'uploading' && (
        <div className="flex items-center justify-center gap-3 py-6">
          <div className="w-5 h-5 border-2 border-garden-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-600">Saving recording…</span>
        </div>
      )}
    </div>
  );
}
