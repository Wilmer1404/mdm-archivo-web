import { apiRequest, cleanQueryParams } from '@/api/client';
import type {
  AdministradoResponse,
  CreateAdministradoPayload,
  CreateDepartamentoPayload,
  CreateEtiquetaPayload,
  CreateTipoDocumentoPayload,
  CreateUsuarioPayload,
  DepartamentoNodo,
  DepartamentoResponse,
  EtiquetaResponse,
  PaginatedResult,
  PermisoResponse,
  QueryUsuariosParams,
  RoleResponse,
  TipoDocumentoResponse,
  UpdateAdministradoPayload,
  UpdateDepartamentoPayload,
  UpdateTipoDocumentoPayload,
  UpdateUsuarioPayload,
  UsuarioResponse,
} from '@/types/api.types';

export const adminApi = {
  // Departamentos
  listarDepartamentos(params?: {
    activo?: boolean;
    search?: string;
  }): Promise<DepartamentoResponse[]> {
    return apiRequest<DepartamentoResponse[]>({
      method: 'GET',
      url: '/departamentos',
      params: params ? cleanQueryParams(params) : undefined,
    });
  },

  obtenerArbolDepartamentos(incluirInactivos = false): Promise<DepartamentoNodo[]> {
    return apiRequest<DepartamentoNodo[]>({
      method: 'GET',
      url: '/departamentos/arbol',
      params: incluirInactivos ? { incluirInactivos: 'true' } : undefined,
    });
  },

  crearDepartamento(payload: CreateDepartamentoPayload): Promise<DepartamentoResponse> {
    return apiRequest<DepartamentoResponse>({
      method: 'POST',
      url: '/departamentos',
      data: payload,
    });
  },

  actualizarDepartamento(
    id: number,
    payload: UpdateDepartamentoPayload,
  ): Promise<DepartamentoResponse> {
    return apiRequest<DepartamentoResponse>({
      method: 'PATCH',
      url: `/departamentos/${id}`,
      data: payload,
    });
  },

  desactivarDepartamento(id: number): Promise<DepartamentoResponse> {
    return apiRequest<DepartamentoResponse>({
      method: 'DELETE',
      url: `/departamentos/${id}`,
    });
  },

  // Usuarios
  listarUsuarios(params: QueryUsuariosParams): Promise<PaginatedResult<UsuarioResponse>> {
    return apiRequest<PaginatedResult<UsuarioResponse>>({
      method: 'GET',
      url: '/usuarios',
      params: cleanQueryParams(params),
    });
  },

  crearUsuario(payload: CreateUsuarioPayload): Promise<UsuarioResponse> {
    return apiRequest<UsuarioResponse>({
      method: 'POST',
      url: '/usuarios',
      data: payload,
    });
  },

  actualizarUsuario(id: string, payload: UpdateUsuarioPayload): Promise<UsuarioResponse> {
    return apiRequest<UsuarioResponse>({
      method: 'PATCH',
      url: `/usuarios/${id}`,
      data: payload,
    });
  },

  eliminarUsuario(
    id: string,
  ): Promise<{ id: string; eliminado: boolean; sesionesRevocadas: number }> {
    return apiRequest<{ id: string; eliminado: boolean; sesionesRevocadas: number }>({
      method: 'DELETE',
      url: `/usuarios/${id}`,
    });
  },

  revocarSesionesUsuario(
    id: string,
  ): Promise<{ usuarioId: string; sesionesRevocadas: number }> {
    return apiRequest<{ usuarioId: string; sesionesRevocadas: number }>({
      method: 'POST',
      url: `/usuarios/${id}/revocar-sesiones`,
    });
  },

  // Roles y Permisos
  listarRoles(): Promise<RoleResponse[]> {
    return apiRequest<RoleResponse[]>({
      method: 'GET',
      url: '/roles',
    });
  },

  listarPermisos(): Promise<PermisoResponse[]> {
    return apiRequest<PermisoResponse[]>({
      method: 'GET',
      url: '/permisos',
    });
  },

  actualizarPermisosRol(rolId: number, permisoIds: number[]): Promise<RoleResponse> {
    return apiRequest<RoleResponse>({
      method: 'PUT',
      url: `/roles/${rolId}/permisos`,
      data: { permisoIds },
    });
  },

  // Catálogos
  listarTiposDocumento(activo?: boolean): Promise<TipoDocumentoResponse[]> {
    return apiRequest<TipoDocumentoResponse[]>({
      method: 'GET',
      url: '/tipos-documento',
      params: activo !== undefined ? { activo } : undefined,
    });
  },

  crearTipoDocumento(payload: CreateTipoDocumentoPayload): Promise<TipoDocumentoResponse> {
    return apiRequest<TipoDocumentoResponse>({
      method: 'POST',
      url: '/tipos-documento',
      data: payload,
    });
  },

  actualizarTipoDocumento(
    id: number,
    payload: UpdateTipoDocumentoPayload,
  ): Promise<TipoDocumentoResponse> {
    return apiRequest<TipoDocumentoResponse>({
      method: 'PATCH',
      url: `/tipos-documento/${id}`,
      data: payload,
    });
  },

  listarAdministrados(params: {
    page?: number;
    limit?: number;
    search?: string;
    tipoPersona?: string;
  }): Promise<PaginatedResult<AdministradoResponse>> {
    return apiRequest<PaginatedResult<AdministradoResponse>>({
      method: 'GET',
      url: '/administrados',
      params: cleanQueryParams(params),
    });
  },

  crearAdministrado(payload: CreateAdministradoPayload): Promise<AdministradoResponse> {
    return apiRequest<AdministradoResponse>({
      method: 'POST',
      url: '/administrados',
      data: payload,
    });
  },

  actualizarAdministrado(
    id: string,
    payload: UpdateAdministradoPayload,
  ): Promise<AdministradoResponse> {
    return apiRequest<AdministradoResponse>({
      method: 'PATCH',
      url: `/administrados/${id}`,
      data: payload,
    });
  },

  listarEtiquetas(): Promise<EtiquetaResponse[]> {
    return apiRequest<EtiquetaResponse[]>({
      method: 'GET',
      url: '/etiquetas',
    });
  },

  crearEtiqueta(payload: CreateEtiquetaPayload): Promise<EtiquetaResponse> {
    return apiRequest<EtiquetaResponse>({
      method: 'POST',
      url: '/etiquetas',
      data: payload,
    });
  },

  eliminarEtiqueta(id: number): Promise<{ id: number; eliminada: boolean }> {
    return apiRequest<{ id: number; eliminada: boolean }>({
      method: 'DELETE',
      url: `/etiquetas/${id}`,
    });
  },
};
