import React from 'react';
import { StatusBadge } from '../components/common/StatusBadge';
import { MOCK_DOCUMENTS } from '../utils/mockData';

export const DocumentHistory: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Document Audit &amp; Ledger History
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Immutable registration records and verification audit trail.
          </p>
        </div>
        <StatusBadge label="Mock Records" variant="warning" />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-6 py-3">Document ID</th>
                <th className="px-6 py-3">Title &amp; Type</th>
                <th className="px-6 py-3">SHA-256 Fingerprint</th>
                <th className="px-6 py-3">Issuer</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Last Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {MOCK_DOCUMENTS.map((doc) => (
                <tr key={doc.documentId} className="hover:bg-slate-800/40">
                  <td className="px-6 py-4 font-mono text-xs text-cyan-300">
                    {doc.documentId}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-200">{doc.title}</div>
                    <div className="text-xs text-slate-400">
                      {doc.documentType}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">
                    {doc.documentHash.slice(0, 18)}...
                  </td>
                  <td className="px-6 py-4 text-slate-300">{doc.issuerName}</td>
                  <td className="px-6 py-4">
                    <StatusBadge label={doc.status} variant="info" />
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge
                      label={doc.lastVerification ?? 'PENDING'}
                      variant={
                        doc.lastVerification === 'MATCH'
                          ? 'success'
                          : doc.lastVerification === 'MISMATCH'
                            ? 'danger'
                            : 'warning'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
