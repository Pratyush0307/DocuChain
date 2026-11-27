import React, { useState } from 'react';
import {
  ShieldCheck,
  UploadCloud,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { verifyDocumentApi } from '../services/api';
import { VerifyResponse } from '../types/document';
import { useAuth } from '../hooks/useAuth';

export const VerifyDocument: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [documentId, setDocumentId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResponse | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a document file to verify.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('document_id', documentId.trim());
    formData.append('file', selectedFile);

    try {
      const res = await verifyDocumentApi(formData);
      setResult(res);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || 'Document verification failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Verify Document Integrity
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Upload a document to compare its computed SHA-256 hash against the
            Hyperledger Fabric ledger.
          </p>
        </div>
        <StatusBadge label="Live Ledger Check" variant="info" />
      </div>

      <form
        onSubmit={handleVerify}
        className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg"
      >
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Document ID
          </label>
          <input
            type="text"
            required
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value)}
            placeholder="e.g., DOC-2026-001"
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 font-mono text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Document to Verify
          </label>
          <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-700 bg-slate-950/60 px-6 py-8 text-center transition hover:border-cyan-500/60">
            <UploadCloud className="h-8 w-8 text-cyan-400" />
            <span className="mt-2 text-sm font-medium text-slate-200">
              {selectedFile
                ? selectedFile.name
                : 'Drop or select document for SHA-256 verification'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Returns MATCH, MISMATCH, or REVOKED against the immutable ledger.
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div
            className={`space-y-2 rounded-lg border p-4 text-xs ${
              result.result === 'MATCH'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              {result.result === 'MATCH' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-400" />
              )}
              <span>Verification Result: {result.result}</span>
            </div>
            {result.message && <p>{result.message}</p>}
            <p className="break-all">
              <span className="text-slate-400">Submitted SHA-256:</span>{' '}
              <span className="font-mono">{result.submitted_hash}</span>
            </p>
            <p>
              <span className="text-slate-400">Document Status:</span>{' '}
              <span className="font-semibold">{result.status}</span>
            </p>
            <p>
              <span className="text-slate-400">Ledger Timestamp:</span>{' '}
              <span className="font-mono">{result.timestamp}</span>
            </p>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || !isAuthenticated}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {loading ? 'Verifying...' : 'Verify Against Ledger'}
          </button>
        </div>
      </form>
    </div>
  );
};
