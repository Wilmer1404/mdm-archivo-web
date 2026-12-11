import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { tokenStore } from '@/api/client';
import type { AuthUsuarioPerfil } from '@/types/api.types';
import { getBrowserDeviceInfo } from '@/utils/format';
import { authApi } from './api';

interface LoginInput {
  dni: string;
  password: string;
  remember: boolean;
}

interface AuthContextValue {
  user: AuthUsuarioPerfil | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (input: LoginInput) => Promise<AuthUsuarioPerfil>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: readonly string[]) => boolean;
  hasAllPermissions: (permissions: readonly string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUsuarioPerfil | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  const clearSessionState = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    return tokenStore.onAuthFailure(() => {
      setUser(null);
      queryClient.clear();
    });
  }, [queryClient]);

  useEffect(() => {
    let active = true;

    async function hydrateSession(): Promise<void> {
      const accessToken = tokenStore.getAccessToken();
      const refreshToken = tokenStore.getRefreshToken();

      if (!accessToken && !refreshToken) {
        if (active) setIsInitializing(false);
        return;
      }

      try {
        // Si tenemos accessToken, validamos con /auth/me (el interceptor rotará si expiró).
        // Si solo tenemos refreshToken, rotamos primero para obtener accessToken.
        if (!accessToken && refreshToken) {
          const rotated = await authApi.refresh({ refreshToken });
          tokenStore.setTokens(rotated.accessToken, rotated.refreshToken);
          if (active) {
            setUser(rotated.usuario);
          }
        } else {
          const perfil = await authApi.getMe();
          if (active) {
            setUser(perfil);
          }
        }
      } catch {
        if (active) {
          clearSessionState();
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    void hydrateSession();

    return () => {
      active = false;
    };
  }, [clearSessionState]);

  const login = useCallback(async ({ dni, password, remember }: LoginInput) => {
    const response = await authApi.login({
      dni: dni.trim(),
      password,
      plataforma: 'WEB',
      dispositivoInfo: getBrowserDeviceInfo(),
    });
    tokenStore.setTokens(response.accessToken, response.refreshToken, remember);
    setUser(response.usuario);
    return response.usuario;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.getRefreshToken();
    try {
      if (tokenStore.getAccessToken()) {
        await authApi.logout(refreshToken ? { refreshToken } : {});
      }
    } catch {
      // Cerramos sesión localmente incluso si el token ya expiró en backend
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const refreshUser = useCallback(async () => {
    const perfil = await authApi.getMe();
    setUser(perfil);
  }, []);

  const permissionsSet = useMemo(() => new Set(user?.permisos ?? []), [user?.permisos]);

  const hasPermission = useCallback(
    (permission: string) => permissionsSet.has(permission),
    [permissionsSet],
  );

  const hasAnyPermission = useCallback(
    (permissions: readonly string[]) => permissions.some((p) => permissionsSet.has(p)),
    [permissionsSet],
  );

  const hasAllPermissions = useCallback(
    (permissions: readonly string[]) => permissions.every((p) => permissionsSet.has(p)),
    [permissionsSet],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitializing,
      login,
      logout,
      refreshUser,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
    }),
    [
      user,
      isInitializing,
      login,
      logout,
      refreshUser,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return context;
}
