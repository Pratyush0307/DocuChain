import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCheck2,
  Files,
  ShieldAlert,
  Activity,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { StatCard } from '../components/dashboard/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { getDashboardStatsApi } from '../services/api';
import { DashboardStatsResponse } from '../types/document';
import { useAuth } from '../hooks/useAuth';

export const Dashboard: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const fetchStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getDashboardStatsApi();
        if (active) setStats(data);
      } catch (err: unknown) {
        if (!active) return;
        const msg =
          (err as { response?: { data?: { detail?: string } } })?.response?.data
            ?.detail || 'Failed to load dashboard metrics from backend.';
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchStats();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center">
        <h2 className="text-xl font-semibold text-slate-100">
          Authentication Required
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Sign in to view live Hyperledger Fabric ledger metrics, document
          registrations, and audit logs.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-flex items-center rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Security &amp; Verification Overview
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Live metrics from PostgreSQL and Hyperledger Fabric Gateway.
          </p>
        </div>
        {loading && (
          <div className="inline-flex items-center gap-2 text-xs text-cyan-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading live metrics...</span>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Registered Documents"
          value={stats?.total_registered ?? 0}
          subtitle={`${stats?.revoked_documents ?? 0} revoked`}
          icon={Files}
          accent="blue"
        />
        <StatCard
          title="Successful Verifications"
          value={stats?.successful_verifications ?? 0}
          subtitle="SHA-256 MATCH outcomes"
          icon={FileCheck2}
          accent="emerald"
        />
        <StatCard
          title="Failed Verifications"
          value={stats?.failed_verifications ?? 0}
          subtitle="MISMATCH or REVOKED checks"
          icon={ShieldAlert}
          accent="rose"
        />
        <StatCard
          title="Fabric Network"
          value={stats?.fabric_connected ? 'Connected' : 'Offline'}
          subtitle={stats?.fabric_message ?? 'Checking gateway...'}
          icon={Activity}
          accent="cyan"
        />
      </div>

      <section className="rounded-xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-slate-950/50">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Recent Document Activity
            </h3>
            <p className="text-xs text-slate-400">
              Latest registration and verification events recorded in PostgreSQL.
            </p>
          </div>
          <StatusBadge
            label={stats?.fabric_connected ? 'Live Ledger' : 'Ledger Offline'}
            variant={stats?.fabric_connected ? 'success' : 'warning'}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-6 py-3">Document ID</th>
                <th className="px-6 py-3">Title</th>
                <th className="px-6 py-3">Action</th>
                <th className="px-6 py-3">Actor</th>
                <th className="px-6 py-3">Outcome</th>
                <th className="px-6 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {!stats || stats.recent_activity.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    No document registrations or verifications recorded yet.
                  </td>
                </tr>
              ) : (
                stats.recent_activity.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40">
                    <td className="px-6 py-4 font-mono text-xs text-cyan-300">
                      {item.document_id}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-200">
                      {item.document_title}
                    </td>
                    <td className="px-6 py-4 text-slate-300">{item.action}</td>
                    <td className="px-6 py-4 text-slate-400">{item.actor}</td>
                    <td className="px-6 py-4">
                      <StatusBadge
                        label={item.outcome}
                        variant={
                          item.outcome === 'MATCH' || item.outcome === 'ACTIVE'
                            ? 'success'
                            : item.outcome === 'MISMATCH' ||
                                item.outcome === 'REVOKED'
                              ? 'danger'
                              : 'info'
                        }
                      />
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">
                      {new Date(item.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
