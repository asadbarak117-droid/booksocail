import axios, { type AxiosRequestConfig } from 'axios';

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthResponse = {
  user: UserProfile;
  token: string;
};

export const ACCESS_TOKEN_KEY = 'bookscial-access-token';
export const AUTH_EXPIRED_EVENT = 'bookscial:auth-expired';

function normalizeApiBaseUrl(configuredUrl: string | undefined) {
  const baseUrl = (configuredUrl || 'http://localhost:5000/api/v1').trim().replace(/\/+$/, '');
  if (/\/api\/v1$/i.test(baseUrl)) return baseUrl;
  if (/\/api$/i.test(baseUrl)) return `${baseUrl}/v1`;
  return `${baseUrl}/api/v1`;
}

export const api = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_URL),
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const hadToken = sessionStorage.getItem(ACCESS_TOKEN_KEY) !== null;
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      if (hadToken) window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await api.request<ApiEnvelope<T>>(config);
  if (!response.data.success) throw new Error(response.data.message || 'The request could not be completed');
  return response.data.data;
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<ApiEnvelope<unknown>>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
