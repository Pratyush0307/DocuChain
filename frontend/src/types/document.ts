export type VerificationOutcome = 'MATCH' | 'MISMATCH' | 'PENDING';

export type DocumentStatus = 'REGISTERED' | 'REVOKED';

export interface DocumentRecord {
  documentId: string;
  title: string;
  documentType: string;
  documentHash: string;
  issuerId: string;
  issuerName: string;
  timestamp: string;
  status: DocumentStatus;
  lastVerification?: VerificationOutcome;
}

export interface ActivityRecord {
  id: string;
  action: 'REGISTER' | 'VERIFY';
  documentId: string;
  documentTitle: string;
  actor: string;
  outcome: VerificationOutcome | 'REGISTERED';
  timestamp: string;
  txNote: string;
}

export interface DashboardMetrics {
  totalRegistered: number;
  successfulVerifications: number;
  failedVerifications: number;
  blockchainStatus: 'DISCONNECTED (MOCK DATA)';
}
