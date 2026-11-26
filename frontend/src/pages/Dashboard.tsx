import React from 'react';
import {
  FileCheck2,
  Files,
  ShieldAlert,
  Activity,
  Info,
} from 'lucide-react';
import { StatCard } from '../components/dashboard/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  MOCK_DASHBOARD_METRICS,
  MOCK_RECENT_ACTIVITY,
} from '../utils/mockData';

export const Dashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Security &amp; Verification Overview
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Monitor document registrations, SHA-256 integrity checks, and ledger
            audit activity.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-300">
          <Info className="h-4 w-4" />
          <span>Displaying sample mock data — backend &amp; Fabric pending</span>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Registered Documents"
          value={MOCK_DASHBOARD_METRICS.totalRegistered}
          subtitle="Mock fingerprint count"
          icon={Files}
          accent="blue"
        />
        <StatCard
          title="Successful Verifications"
          value={MOCK_DASHBOARD_METRICS.successfulVerifications}
          subtitle="SHA-256 MATCH outcomes (mock)"
          icon={FileCheck2}
          accent="emerald"
        />
        <StatCard
          title="Failed Verifications"
          value={MOCK_DASHBOARD_METRICS.failedVerifications}
          subtitle="SHA-256 MISMATCH alerts (mock)"
          icon={ShieldAlert}
          accent="rose"
        />
        <StatCard
          title="Ledger Integration"
          value="Pending"
          subtitle={MOCK_DASHBOARD_METRICS.blockchainStatus}
          icon={Activity}
          accent="cyan"
        />
      </div>

      <section className="rounded-xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-slate-950/50">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Recent Document Activity (Mock)
            </h3>
            <p className="text-xs text-slate-400">
              Latest registration and verification events previewed in UI.
            </p>
          </div>
          <StatusBadge label="Sample Data" variant="warning" />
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
              {MOCK_RECENT_ACTIVITY.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/40">
                  <td className="px-6 py-4 font-mono text-xs text-cyan-300">
                    {item.documentId}
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-200">
                    {item.documentTitle}
                  </td>
                  <td className="px-6 py-4 text-slate-300">{item.action}</td>
                  <td className="px-6 py-4 text-slate-400">{item.actor}</td>
                  <td className="px-6 py-4">
                    <StatusBadge
                      label={item.outcome}
                      variant={
                        item.outcome === 'MATCH'
                          ? 'success'
                          : item.outcome === 'MISMATCH'
                            ? 'danger'
                            : 'info'
                      }
                    />
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">
                    {item.timestamp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
