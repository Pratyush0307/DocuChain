import { ActivityRecord, DashboardMetrics, DocumentRecord } from '../types/document';

/**
 * Clearly labelled mock data for initial UI scaffolding.
 * Backend and Hyperledger Fabric network are not yet connected.
 */
export const MOCK_DASHBOARD_METRICS: DashboardMetrics = {
  totalRegistered: 142,
  successfulVerifications: 389,
  failedVerifications: 7,
  blockchainStatus: 'DISCONNECTED (MOCK DATA)',
};

export const MOCK_RECENT_ACTIVITY: ActivityRecord[] = [
  {
    id: 'ACT-1001',
    action: 'VERIFY',
    documentId: 'DOC-2026-0891',
    documentTitle: 'Official Academic Transcript — Batch 2026',
    actor: 'verifier@partner-uni.edu',
    outcome: 'MATCH',
    timestamp: '2026-11-26 14:22:10 UTC',
    txNote: 'Mock UI preview — Fabric not connected',
  },
  {
    id: 'ACT-1002',
    action: 'REGISTER',
    documentId: 'DOC-2026-0892',
    documentTitle: 'Degree Certificate #4419',
    actor: 'registrar@university.edu',
    outcome: 'REGISTERED',
    timestamp: '2026-11-26 13:50:44 UTC',
    txNote: 'Mock UI preview — Fabric not connected',
  },
  {
    id: 'ACT-1003',
    action: 'VERIFY',
    documentId: 'DOC-2026-0874',
    documentTitle: 'Vendor Compliance Clearance',
    actor: 'audit@enterprise.io',
    outcome: 'MISMATCH',
    timestamp: '2026-11-26 11:18:05 UTC',
    txNote: 'Mock UI preview — Hash mismatch simulation',
  },
  {
    id: 'ACT-1004',
    action: 'VERIFY',
    documentId: 'DOC-2026-0860',
    documentTitle: 'ISO-27001 Attestation Letter',
    actor: 'compliance@client.org',
    outcome: 'MATCH',
    timestamp: '2026-11-25 17:04:31 UTC',
    txNote: 'Mock UI preview — Fabric not connected',
  },
];

export const MOCK_DOCUMENTS: DocumentRecord[] = [
  {
    documentId: 'DOC-2026-0892',
    title: 'Degree Certificate #4419',
    documentType: 'Academic Credential',
    documentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    issuerId: 'ORG-UNIV-01',
    issuerName: 'Office of the Registrar',
    timestamp: '2026-11-26 13:50:44 UTC',
    status: 'REGISTERED',
    lastVerification: 'MATCH',
  },
  {
    documentId: 'DOC-2026-0891',
    title: 'Official Academic Transcript — Batch 2026',
    documentType: 'Transcript',
    documentHash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
    issuerId: 'ORG-UNIV-01',
    issuerName: 'Office of the Registrar',
    timestamp: '2026-11-25 09:12:00 UTC',
    status: 'REGISTERED',
    lastVerification: 'MATCH',
  },
  {
    documentId: 'DOC-2026-0874',
    title: 'Vendor Compliance Clearance',
    documentType: 'Compliance Certificate',
    documentHash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    issuerId: 'ORG-AUDIT-02',
    issuerName: 'Internal Audit Authority',
    timestamp: '2026-11-24 16:40:12 UTC',
    status: 'REGISTERED',
    lastVerification: 'MISMATCH',
  },
];
