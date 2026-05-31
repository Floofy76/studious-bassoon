import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Users, FileText, DollarSign, Receipt, Image, Mic, Plus } from 'lucide-react';

function StatCard({ icon: Icon, label, value, color, to }) {
  const inner = (
    <div className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <div className="text-sm text-gray-500">{label}</div>
      </div>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

export default function Dashboard() {
  const [stats, setStats] = useState({
    projects: 0, clients: 0, quotes: 0,
    receipts: 0, images: 0, voices: 0,
    receiptTotal: 0, quotesTotal: 0
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [recentQuotes, setRecentQuotes] = useState([]);

  useEffect(() => {
    const load = async () => {
      const [projects, clients, quotes, files] = await Promise.all([
        fetch('/api/projects').then(r => r.json()),
        fetch('/api/clients').then(r => r.json()),
        fetch('/api/quotes').then(r => r.json()),
        fetch('/api/files').then(r => r.json()),
      ]);
      setStats({
        projects: projects.length,
        clients: clients.length,
        quotes: quotes.length,
        receipts: files.filter(f => f.type === 'receipt').length,
        images: files.filter(f => f.type === 'image').length,
        voices: files.filter(f => f.type === 'voice').length,
        receiptTotal: files.filter(f => f.type === 'receipt').reduce((s, f) => s + (f.amount || 0), 0),
        quotesTotal: quotes.reduce((s, q) => s + (q.total || 0), 0),
      });
      setRecentProjects(projects.slice(0, 5));
      setRecentQuotes(quotes.slice(0, 5));
    };
    load();
  }, []);

  const statusBadge = (s) => {
    const map = { active: 'badge-green', completed: 'badge-blue', quoted: 'badge-yellow' };
    return <span className={map[s] || 'badge-gray'}>{s}</span>;
  };

  const quoteBadge = (s) => {
    const map = { draft: 'badge-gray', sent: 'badge-blue', accepted: 'badge-green', rejected: 'badge-red' };
    return <span className={map[s] || 'badge-gray'}>{s}</span>;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <div className="flex gap-2">
          <Link to="/projects" className="btn-primary">
            <Plus className="w-4 h-4" /> New Project
          </Link>
          <Link to="/quotes/new" className="btn-secondary">
            <FileText className="w-4 h-4" /> New Quote
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={FolderOpen} label="Active Projects" value={stats.projects} color="bg-green-100 text-green-600" to="/projects" />
        <StatCard icon={Users} label="Clients" value={stats.clients} color="bg-blue-100 text-blue-600" to="/clients" />
        <StatCard icon={FileText} label="Quotes" value={stats.quotes} color="bg-amber-100 text-amber-600" to="/quotes" />
        <StatCard icon={DollarSign} label="Quotes Value" value={`$${stats.quotesTotal.toFixed(2)}`} color="bg-purple-100 text-purple-600" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard icon={Receipt} label="Receipts" value={stats.receipts} color="bg-orange-100 text-orange-600" />
        <StatCard icon={Image} label="Photos" value={stats.images} color="bg-pink-100 text-pink-600" />
        <StatCard icon={Mic} label="Voice Notes" value={stats.voices} color="bg-indigo-100 text-indigo-600" />
      </div>

      {/* Recent activity */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Recent Projects</h2>
            <Link to="/projects" className="text-sm text-garden-600 hover:text-garden-700">View all</Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">
              No projects yet.{' '}
              <Link to="/projects" className="text-garden-600">Create one</Link>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recentProjects.map(p => (
                <li key={p.id}>
                  <Link to={`/projects/${p.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{p.name}</div>
                      <div className="text-xs text-gray-500">{p.client_name || 'No client'}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{p.file_count} files</span>
                      {statusBadge(p.status)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Recent Quotes</h2>
            <Link to="/quotes" className="text-sm text-garden-600 hover:text-garden-700">View all</Link>
          </div>
          {recentQuotes.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">
              No quotes yet.{' '}
              <Link to="/quotes/new" className="text-garden-600">Create one</Link>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recentQuotes.map(q => (
                <li key={q.id}>
                  <Link to={`/quotes/${q.id}/edit`} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{q.quote_number}</div>
                      <div className="text-xs text-gray-500">{q.client_name || 'No client'}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">${(q.total || 0).toFixed(2)}</span>
                      {quoteBadge(q.status)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
