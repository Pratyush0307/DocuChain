import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ShieldCheck,
  History,
  LogIn,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/register', label: 'Register Document', icon: FilePlus2 },
  { to: '/verify', label: 'Verify Document', icon: ShieldCheck },
  { to: '/history', label: 'Document History', icon: History },
];

export const Sidebar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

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

        {!isAuthenticated && (
          <NavLink
            to="/login"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
              }`
            }
          >
            <LogIn className="h-4 w-4 shrink-0" />
            <span>Sign In</span>
          </NavLink>
        )}
      </nav>

      <div className="border-t border-slate-800 p-4">
        {isAuthenticated && user ? (
          <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
            <div>
              <p className="truncate text-xs font-semibold text-slate-100">
                {user.full_name}
              </p>
              <p className="truncate text-[11px] text-slate-400">{user.email}</p>
              <p className="mt-1 inline-block rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                {user.role} · {user.organization}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <p className="text-xs font-semibold text-slate-300">Not Signed In</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Sign in as Issuer, Verifier, or Admin to access ledger operations.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
