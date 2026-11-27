export type UserRole = 'ISSUER' | 'VERIFIER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  organization: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DocumentOut {
  document_id: string;
  title: string;
  document_type: string;
  document_hash: string;
  original_filename: string;
  file_size: number;
  issuer_id: string;
  status: 'ACTIVE' | 'REVOKED';
  tx_id: string;
  revocation_reason?: string | null;
  created_at: string;
  revoked_at?: string | null;
}

export interface VerifyResponse {
  document_id: string;
  submitted_hash: string;
  result: 'MATCH' | 'MISMATCH' | 'REVOKED';
  valid: boolean;
  status: string;
  timestamp: string;
  tx_id?: string | null;
  message?: string | null;
}

export interface LedgerHistoryEntry {
  txId: string;
  timestamp: string;
  isDelete: boolean;
  record: Record<string, unknown> | null;
}

export interface DocumentHistoryResponse {
  document_id: string;
  history_supported: boolean;
  history: LedgerHistoryEntry[];
}

export interface ActivityItem {
  id: string;
  action: 'REGISTER' | 'VERIFY';
  document_id: string;
  document_title: string;
  actor: string;
  outcome: string;
  timestamp: string;
}

export interface DashboardStatsResponse {
  total_registered: number;
  successful_verifications: number;
  failed_verifications: number;
  revoked_documents: number;
  fabric_connected: boolean;
  fabric_message: string;
  recent_activity: ActivityItem[];
}
