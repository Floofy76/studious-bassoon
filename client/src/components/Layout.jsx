import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, FolderOpen, Users, Tag, FileText,
  Settings, Menu, X, Leaf
} from 'lucide-react';

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/projects', icon: FolderOpen, label: 'Projects' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/quotes', icon: FileText, label: 'Quotes' },
  { to: '/prices', icon: Tag, label: 'Price List' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Layout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar – desktop */}
      <aside className="hidden md:flex flex-col w-60 bg-garden-800 text-white shrink-0">
        <div className="flex items-center gap-2 px-5 py-5 border-b border-garden-700">
          <Leaf className="w-6 h-6 text-garden-300" />
          <span className="text-lg font-bold tracking-tight">GardenPro</span>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {nav.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-garden-700 text-white'
                    : 'text-garden-200 hover:bg-garden-700 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-5 py-4 border-t border-garden-700 text-xs text-garden-400">
          GardenPro v1.0
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-garden-800 text-white">
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-garden-300" />
            <span className="font-bold">GardenPro</span>
          </div>
          <button onClick={() => setOpen(!open)} className="p-1">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile nav drawer */}
        {open && (
          <div className="md:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setOpen(false)}>
            <aside className="w-60 h-full bg-garden-800 text-white flex flex-col" onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-2 px-5 py-5 border-b border-garden-700">
                <Leaf className="w-6 h-6 text-garden-300" />
                <span className="text-lg font-bold">GardenPro</span>
              </div>
              <nav className="flex-1 px-3 py-4 space-y-1">
                {nav.map(({ to, icon: Icon, label, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive ? 'bg-garden-700 text-white' : 'text-garden-200 hover:bg-garden-700 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {label}
                  </NavLink>
                ))}
              </nav>
            </aside>
          </div>
        )}

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
