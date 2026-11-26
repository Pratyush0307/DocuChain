import React, { useState } from 'react';
import { FilePlus2, UploadCloud, AlertCircle } from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';

export const RegisterDocument: React.FC = () => {
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState('Academic Credential');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNote(
      'UI placeholder only: Document upload, SHA-256 hashing, and Fabric chaincode registration will be wired in the next phase.'
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Register Official Document
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Compute SHA-256 fingerprint and anchor metadata to Hyperledger
            Fabric while keeping the file off-chain.
          </p>
        </div>
        <StatusBadge label="Issuer Portal (UI)" variant="info" />
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg"
      >
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            Document Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Bachelor of Science Degree Certificate"
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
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
            <option>Academic Credential</option>
            <option>Transcript</option>
            <option>Compliance Certificate</option>
            <option>Legal Contract</option>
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
                : 'Select a PDF or official document'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Only the SHA-256 hash is committed to the blockchain ledger.
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        {submittedNote && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{submittedNote}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <FilePlus2 className="h-4 w-4" />
            Register Fingerprint
          </button>
        </div>
      </form>
    </div>
  );
};
