import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ShieldCheck,
  History,
  LogIn,
  Shield,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/register', label: 'Register Document', icon: FilePlus2 },
  { to: '/verify', label: 'Verify Document', icon: ShieldCheck },
  { to: '/history', label: 'Document History', icon: History },
  { to: '/login', label: 'Issuer Login', icon: LogIn },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950/95">
      <div className="flex items-center gap-3 border-b border-slate-800 px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <span className="block text-base font-semibold tracking-tight text-slate-100">
            DocuChain
          </span>
          <span className="block text-[11px] font-medium uppercase tracking-widest text-cyan-400">
            Integrity Ledger
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3">
          <p className="text-xs font-semibold text-amber-300">
            Preview Mode (Mock Data)
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-amber-200/80">
            Fabric network &amp; backend API integration pending.
          </p>
        </div>
      </div>
    </aside>
  );
};
