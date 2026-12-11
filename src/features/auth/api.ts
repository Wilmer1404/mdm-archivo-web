import { apiRequest } from '@/api/client';
import type {
  AuthTokensResponse,
  AuthUsuarioPerfil,
  LoginPayload,
  LogoutPayload,
  RefreshTokenPayload,
} from '@/types/api.types';

export const authApi = {
  login(payload: LoginPayload): Promise<AuthTokensResponse> {
    return apiRequest<AuthTokensResponse>({
      method: 'POST',
      url: '/auth/login',
      data: payload,
    });
  },

  refresh(payload: RefreshTokenPayload): Promise<AuthTokensResponse> {
    return apiRequest<AuthTokensResponse>({
      method: 'POST',
      url: '/auth/refresh',
      data: payload,
    });
  },

  logout(payload: LogoutPayload): Promise<{ mensaje: string; sesionRevocada: boolean }> {
    return apiRequest<{ mensaje: string; sesionRevocada: boolean }>({
      method: 'POST',
      url: '/auth/logout',
      data: payload,
    });
  },

  getMe(): Promise<AuthUsuarioPerfil> {
    return apiRequest<AuthUsuarioPerfil>({
      method: 'GET',
      url: '/auth/me',
    });
  },
};
