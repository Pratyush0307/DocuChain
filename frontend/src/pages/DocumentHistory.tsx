import React, { useEffect, useState } from 'react';
import { History, Ban, AlertCircle, Loader2, X } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  getDocumentHistoryApi,
  listDocumentsApi,
  revokeDocumentApi,
} from '../services/api';
import { DocumentHistoryResponse, DocumentOut } from '../types/document';
import { useAuth } from '../hooks/useAuth';

export const DocumentHistory: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [documents, setDocuments] = useState<DocumentOut[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedHistory, setSelectedHistory] =
    useState<DocumentHistoryResponse | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadDocuments = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listDocumentsApi();
      setDocuments(data);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || 'Failed to load document records.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const fetchDocs = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await listDocumentsApi();
        if (active) setDocuments(data);
      } catch (err: unknown) {
        if (!active) return;
        const msg =
          (err as { response?: { data?: { detail?: string } } })?.response?.data
            ?.detail || 'Failed to load document records.';
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchDocs();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleViewHistory = async (documentId: string) => {
    setError(null);
    try {
      const history = await getDocumentHistoryApi(documentId);
      setSelectedHistory(history);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || 'Failed to query ledger history.';
      setError(msg);
    }
  };

  const handleRevoke = async (documentId: string) => {
    const reason = window.prompt(
      `Enter revocation reason for ${documentId}:`
    );
    if (!reason || reason.trim().length < 3) return;
    setRevokingId(documentId);
    setError(null);
    try {
      await revokeDocumentApi(documentId, reason.trim());
      loadDocuments();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || 'Document revocation failed.';
      setError(msg);
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Document Audit &amp; Ledger History
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Registered documents, immutable Fabric transaction history, and
            administrator revocation controls.
          </p>
        </div>
        {loading && <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />}
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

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
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {documents.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    {isAuthenticated
                      ? 'No documents registered yet.'
                      : 'Sign in to view registered documents.'}
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.document_id} className="hover:bg-slate-800/40">
                    <td className="px-6 py-4 font-mono text-xs text-cyan-300">
                      {doc.document_id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-200">
                        {doc.title}
                      </div>
                      <div className="text-xs text-slate-400">
                        {doc.document_type}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">
                      {doc.document_hash.slice(0, 18)}...
                    </td>
                    <td className="px-6 py-4 text-slate-300">{doc.issuer_id}</td>
                    <td className="px-6 py-4">
                      <StatusBadge
                        label={doc.status}
                        variant={doc.status === 'ACTIVE' ? 'success' : 'danger'}
                      />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewHistory(doc.document_id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-cyan-300 hover:border-cyan-500/40"
                        >
                          <History className="h-3.5 w-3.5" />
                          History
                        </button>
                        {user?.role === 'ADMIN' && doc.status === 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={revokingId === doc.document_id}
                            onClick={() => handleRevoke(doc.document_id)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/20"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Revoke
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedHistory && (
        <div className="rounded-xl border border-cyan-500/30 bg-slate-900/90 p-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-cyan-300">
              Immutable Ledger History — {selectedHistory.document_id}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedHistory(null)}
              className="text-slate-400 hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {selectedHistory.history.map((entry) => (
              <div
                key={entry.txId}
                className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
              >
                <p className="font-mono text-cyan-300">TxID: {entry.txId}</p>
                <p className="mt-1 text-slate-400">
                  Timestamp: {entry.timestamp}
                </p>
                {entry.record && (
                  <pre className="mt-2 overflow-x-auto text-[11px] text-slate-300">
                    {JSON.stringify(entry.record, null, 2)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
