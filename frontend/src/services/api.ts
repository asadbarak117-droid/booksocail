import axios, {
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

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
  role: "USER" | "ADMIN";
  createdAt: string;
  updatedAt: string;
};

export type AuthResponse = {
  user: Omit<UserProfile, "role">;
  accessToken: string;
};

export const AUTH_EXPIRED_EVENT = "bookscial:auth-expired";

let accessToken: string | null = null;
let refreshInFlight: Promise<string> | null = null;

export function setAccessToken(token: string) {
  accessToken = token;
}

export function clearAccessToken() {
  accessToken = null;
}

function normalizeApiBaseUrl(configuredUrl: string | undefined) {
  const baseUrl = (configuredUrl || "http://localhost:5000/api/v1")
    .trim()
    .replace(/\/+$/, "");

  if (/\/api\/v1$/i.test(baseUrl)) return baseUrl;
  if (/\/api$/i.test(baseUrl)) return `${baseUrl}/v1`;

  return `${baseUrl}/api/v1`;
}

const baseURL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15_000,
  withCredentials: true,
});

const refreshClient = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15_000,
  withCredentials: true,
});

function isAuthEntry(url = "") {
  return /\/auth\/(login|register|refresh)(\?|$)/.test(url);
}

api.interceptors.request.use((config) => {
  // برای FormData باید مرورگر Content-Type و boundary را خودش تنظیم کند.
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    config.headers.delete("Content-Type");
  }

  if (accessToken && !isAuthEntry(config.url)) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }

  return config;
});

export async function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = refreshClient
      .post<ApiEnvelope<{ accessToken: string }>>("/auth/refresh")
      .then((response) => {
        if (!response.data.success || !response.data.data?.accessToken) {
          throw new Error("Session could not be restored");
        }

        accessToken = response.data.data.accessToken;
        return accessToken;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _authRetried?: boolean;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const config = error.config as
      | (InternalAxiosRequestConfig & {
          _authRetried?: boolean;
        })
      | undefined;

    if (!config || config._authRetried || isAuthEntry(config.url)) {
      if (!isAuthEntry(config?.url)) {
        clearAccessToken();
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      }

      return Promise.reject(error);
    }

    config._authRetried = true;

    try {
      const token = await refreshAccessToken();

      config.headers.set("Authorization", `Bearer ${token}`);

      return await api.request(config);
    } catch (refreshError) {
      clearAccessToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));

      return Promise.reject(refreshError);
    }
  },
);

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await api.request<ApiEnvelope<T>>(config);

  if (!response.data.success) {
    throw new Error(
      response.data.message || "The request could not be completed",
    );
  }

  return response.data.data;
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<ApiEnvelope<unknown>>(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
