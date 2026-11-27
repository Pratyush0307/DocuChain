import axios from 'axios';
import {
  DashboardStatsResponse,
  DocumentHistoryResponse,
  DocumentOut,
  TokenResponse,
  User,
  VerifyResponse,
} from '../types/document';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const TOKEN_STORAGE_KEY = 'docuchain_token';
export const USER_STORAGE_KEY = 'docuchain_user';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function checkBackendHealth(): Promise<{
  status: string;
  fabric_configured: boolean;
  fabric_connected: boolean;
}> {
  const response = await apiClient.get('/health');
  return response.data;
}

export async function loginApi(
  email: string,
  password: string
): Promise<TokenResponse> {
  const response = await apiClient.post<TokenResponse>('/auth/login', {
    email,
    password,
  });
  return response.data;
}

export async function getMeApi(): Promise<User> {
  const response = await apiClient.get<User>('/auth/me');
  return response.data;
}

export async function getDashboardStatsApi(): Promise<DashboardStatsResponse> {
  const response = await apiClient.get<DashboardStatsResponse>(
    '/history/dashboard'
  );
  return response.data;
}

export async function registerDocumentApi(
  formData: FormData
): Promise<DocumentOut> {
  const response = await apiClient.post<DocumentOut>(
    '/documents/register',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    }
  );
  return response.data;
}

export async function verifyDocumentApi(
  formData: FormData
): Promise<VerifyResponse> {
  const response = await apiClient.post<VerifyResponse>('/verify', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function listDocumentsApi(): Promise<DocumentOut[]> {
  const response = await apiClient.get<DocumentOut[]>('/documents');
  return response.data;
}

export async function revokeDocumentApi(
  documentId: string,
  reason: string
): Promise<DocumentOut> {
  const response = await apiClient.post<DocumentOut>(
    `/documents/${encodeURIComponent(documentId)}/revoke`,
    { reason }
  );
  return response.data;
}

export async function getDocumentHistoryApi(
  documentId: string
): Promise<DocumentHistoryResponse> {
  const response = await apiClient.get<DocumentHistoryResponse>(
    `/history/${encodeURIComponent(documentId)}`
  );
  return response.data;
}
