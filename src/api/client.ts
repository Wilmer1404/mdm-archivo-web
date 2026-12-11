import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import type { ApiSuccessResponse, AuthTokensResponse } from '@/types/api.types';
import { normalizeApiError } from './errors';

const ACCESS_TOKEN_KEY = 'mdm_archivo_access_token';
const REFRESH_TOKEN_KEY = 'mdm_archivo_refresh_token';
const REMEMBER_SESSION_KEY = 'mdm_archivo_remember';

interface StoredTokens {
  accessToken: string | null;
  refreshToken: string | null;
  remember: boolean;
}

function getStorage(remember: boolean): Storage {
  return remember ? window.localStorage : window.sessionStorage;
}

function readInitialTokens(): StoredTokens {
  try {
    const rememberFlag = window.localStorage.getItem(REMEMBER_SESSION_KEY) === 'true';
    const localRefresh = window.localStorage.getItem(REFRESH_TOKEN_KEY);
    const localAccess = window.localStorage.getItem(ACCESS_TOKEN_KEY);

    if (rememberFlag && (localRefresh || localAccess)) {
      return {
        accessToken: localAccess,
        refreshToken: localRefresh,
        remember: true,
      };
    }

    const sessionRefresh = window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
    const sessionAccess = window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
    return {
      accessToken: sessionAccess,
      refreshToken: sessionRefresh,
      remember: false,
    };
  } catch {
    return { accessToken: null, refreshToken: null, remember: false };
  }
}

let tokenState: StoredTokens = readInitialTokens();
let authFailureListener: (() => void) | null = null;
let refreshPromise: Promise<string> | null = null;

export const tokenStore = {
  getAccessToken(): string | null {
    return tokenState.accessToken;
  },
  getRefreshToken(): string | null {
    return tokenState.refreshToken;
  },
  isRemembered(): boolean {
    return tokenState.remember;
  },
  setTokens(accessToken: string, refreshToken: string, remember?: boolean): void {
    const shouldRemember = remember ?? tokenState.remember;
    tokenState = { accessToken, refreshToken, remember: shouldRemember };

    try {
      // Limpia el storage opuesto para evitar inconsistencias
      const activeStorage = getStorage(shouldRemember);
      const inactiveStorage = getStorage(!shouldRemember);
      inactiveStorage.removeItem(ACCESS_TOKEN_KEY);
      inactiveStorage.removeItem(REFRESH_TOKEN_KEY);

      if (shouldRemember) {
        window.localStorage.setItem(REMEMBER_SESSION_KEY, 'true');
      } else {
        window.localStorage.removeItem(REMEMBER_SESSION_KEY);
      }

      activeStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      activeStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch {
      // Silencioso si el navegador bloquea storage; sigue funcionando en memoria
    }
  },
  clear(): void {
    tokenState = { accessToken: null, refreshToken: null, remember: false };
    try {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
      window.localStorage.removeItem(REMEMBER_SESSION_KEY);
      window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Ignorar errores de storage
    }
  },
  onAuthFailure(listener: () => void): () => void {
    authFailureListener = listener;
    return () => {
      if (authFailureListener === listener) {
        authFailureListener = null;
      }
    };
  },
};

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const rawClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
  },
});

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
  },
});

function isAuthBypassUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/logout')
  );
}

async function performSilentRefresh(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const currentRefreshToken = tokenStore.getRefreshToken();
  if (!currentRefreshToken) {
    tokenStore.clear();
    authFailureListener?.();
    throw new Error('No hay refresh token disponible.');
  }

  refreshPromise = (async () => {
    try {
      const response = await rawClient.post<ApiSuccessResponse<AuthTokensResponse>>(
        '/auth/refresh',
        { refreshToken: currentRefreshToken },
      );
      const data = response.data.data;
      tokenStore.setTokens(data.accessToken, data.refreshToken);
      return data.accessToken;
    } catch (refreshError) {
      tokenStore.clear();
      authFailureListener?.();
      throw normalizeApiError(refreshError);
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.getAccessToken();
  if (token && !isAuthBypassUrl(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) {
      return Promise.reject(normalizeApiError(error));
    }

    const originalRequest = error.config as RetryableRequestConfig;
    const status = error.response?.status;

    if (
      status === 401 &&
      !originalRequest._retry &&
      !isAuthBypassUrl(originalRequest.url) &&
      tokenStore.getRefreshToken()
    ) {
      originalRequest._retry = true;
      try {
        const newAccessToken = await performSilentRefresh();
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return await apiClient.request(originalRequest);
      } catch (refreshErr) {
        return Promise.reject(normalizeApiError(refreshErr));
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);

/**
 * Helper tipado que desenvuelve automáticamente `{ success: true, data: T, timestamp }`
 */
export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<ApiSuccessResponse<T>>(config);
  return response.data.data;
}

/**
 * Limpia query params undefined/null/vacíos para cumplir `forbidNonWhitelisted` y DTOs estrictos
 */
export function cleanQueryParams<T extends object>(params: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    if (Array.isArray(value)) {
      if (value.length > 0) {
        cleaned[key] = value.join(',');
      }
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
}
