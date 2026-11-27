import React, { useState } from 'react';
import {
  FilePlus2,
  UploadCloud,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { registerDocumentApi } from '../services/api';
import { DocumentOut } from '../types/document';
import { useAuth } from '../hooks/useAuth';

export const RegisterDocument: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [documentId, setDocumentId] = useState('');
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState('ACADEMIC_CERTIFICATE');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DocumentOut | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a document file to hash and register.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('title', title);
    formData.append('document_type', documentType);
    if (documentId.trim()) {
      formData.append('document_id', documentId.trim());
    }
    formData.append('file', selectedFile);

    try {
      const registered = await registerDocumentApi(formData);
      setResult(registered);
      setTitle('');
      setDocumentId('');
      setSelectedFile(null);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || 'Document registration failed.';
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
            Register Official Document
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Compute SHA-256 fingerprint, store file off-chain, and commit hash to
            Hyperledger Fabric.
          </p>
        </div>
        <StatusBadge
          label={user ? `Role: ${user.role}` : 'Sign In Required'}
          variant={
            user?.role === 'ISSUER' || user?.role === 'ADMIN'
              ? 'success'
              : 'warning'
          }
        />
      </div>

      {!isAuthenticated && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Please sign in with an ISSUER or ADMIN account to register
            documents.
          </span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
              Document Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Bachelor of Science Degree"
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
              Document ID (Optional)
            </label>
            <input
              type="text"
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              placeholder="Auto-generated if blank (e.g. DOC-2026-001)"
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 font-mono text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Document Type
          </label>
          <select
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ACADEMIC_CERTIFICATE">ACADEMIC_CERTIFICATE</option>
            <option value="TRANSCRIPT">TRANSCRIPT</option>
            <option value="COMPLIANCE_CERTIFICATE">COMPLIANCE_CERTIFICATE</option>
            <option value="LEGAL_CONTRACT">LEGAL_CONTRACT</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Document File
          </label>
          <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-700 bg-slate-950/60 px-6 py-8 text-center transition hover:border-cyan-500/60">
            <UploadCloud className="h-8 w-8 text-cyan-400" />
            <span className="mt-2 text-sm font-medium text-slate-200">
              {selectedFile
                ? selectedFile.name
                : 'Select a PDF, image, text, or Word document'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Only the SHA-256 hash is committed to Hyperledger Fabric.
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
          <div className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
            <div className="flex items-center gap-2 font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Document Registered on Hyperledger Fabric</span>
            </div>
            <p>
              <span className="text-slate-400">Document ID:</span>{' '}
              <span className="font-mono text-cyan-300">{result.document_id}</span>
            </p>
            <p className="break-all">
              <span className="text-slate-400">SHA-256 Hash:</span>{' '}
              <span className="font-mono">{result.document_hash}</span>
            </p>
            <p className="break-all">
              <span className="text-slate-400">Fabric Tx ID:</span>{' '}
              <span className="font-mono">{result.tx_id}</span>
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
              <FilePlus2 className="h-4 w-4" />
            )}
            {loading ? 'Submitting to Ledger...' : 'Register Fingerprint'}
          </button>
        </div>
      </form>
    </div>
  );
};
