import { apiRequest, cleanQueryParams } from '@/api/client';
import type {
  AdministradoResponse,
  AsignarDepartamentoExpedientePayload,
  AuditoriaEventoResponse,
  CreateAdministradoPayload,
  CreateEtiquetaPayload,
  CreateExpedientePayload,
  DepartamentoNodo,
  DepartamentoResponse,
  DerivacionResponse,
  DerivarExpedientePayload,
  EtiquetaResponse,
  ExpedienteDetail,
  ExpedienteListItem,
  ExpedientesResumenKpi,
  LoteResponse,
  PaginatedResult,
  QueryExpedientesParams,
  TipoDocumentoResponse,
  UpdateExpedientePayload,
} from '@/types/api.types';

export const expedientesApi = {
  obtenerResumenKpi(): Promise<ExpedientesResumenKpi> {
    return apiRequest<ExpedientesResumenKpi>({
      method: 'GET',
      url: '/expedientes/resumen-kpi',
    });
  },

  listar(params: QueryExpedientesParams): Promise<PaginatedResult<ExpedienteListItem>> {
    return apiRequest<PaginatedResult<ExpedienteListItem>>({
      method: 'GET',
      url: '/expedientes',
      params: cleanQueryParams(params),
    });
  },

  obtenerPorId(id: string): Promise<ExpedienteDetail> {
    return apiRequest<ExpedienteDetail>({
      method: 'GET',
      url: `/expedientes/${id}`,
    });
  },

  crear(payload: CreateExpedientePayload): Promise<ExpedienteListItem> {
    return apiRequest<ExpedienteListItem>({
      method: 'POST',
      url: '/expedientes',
      data: payload,
    });
  },

  actualizar(id: string, payload: UpdateExpedientePayload): Promise<ExpedienteListItem> {
    return apiRequest<ExpedienteListItem>({
      method: 'PATCH',
      url: `/expedientes/${id}`,
      data: payload,
    });
  },

  eliminar(id: string): Promise<{ id: string; eliminado: boolean }> {
    return apiRequest<{ id: string; eliminado: boolean }>({
      method: 'DELETE',
      url: `/expedientes/${id}`,
    });
  },

  asignarDepartamento(
    expedienteId: string,
    payload: AsignarDepartamentoExpedientePayload,
  ): Promise<ExpedienteListItem> {
    return apiRequest<ExpedienteListItem>({
      method: 'POST',
      url: `/expedientes/${expedienteId}/departamentos`,
      data: payload,
    });
  },

  removerDepartamento(
    expedienteId: string,
    departamentoId: number,
  ): Promise<{ expedienteId: string; departamentoId: number; removido: boolean }> {
    return apiRequest<{ expedienteId: string; departamentoId: number; removido: boolean }>({
      method: 'DELETE',
      url: `/expedientes/${expedienteId}/departamentos/${departamentoId}`,
    });
  },

  derivar(expedienteId: string, payload: DerivarExpedientePayload): Promise<DerivacionResponse> {
    return apiRequest<DerivacionResponse>({
      method: 'POST',
      url: `/expedientes/${expedienteId}/derivar`,
      data: payload,
    });
  },

  listarDerivaciones(expedienteId: string): Promise<DerivacionResponse[]> {
    return apiRequest<DerivacionResponse[]>({
      method: 'GET',
      url: `/expedientes/${expedienteId}/derivaciones`,
    });
  },
};

export const catalogosApi = {
  listarDepartamentos(activo?: boolean): Promise<DepartamentoResponse[]> {
    return apiRequest<DepartamentoResponse[]>({
      method: 'GET',
      url: '/departamentos',
      params: cleanQueryParams({ activo }),
    });
  },

  obtenerArbolDepartamentos(): Promise<DepartamentoNodo[]> {
    return apiRequest<DepartamentoNodo[]>({
      method: 'GET',
      url: '/departamentos/arbol',
    });
  },

  buscarAdministrados(search?: string, limit = 20): Promise<PaginatedResult<AdministradoResponse>> {
    return apiRequest<PaginatedResult<AdministradoResponse>>({
      method: 'GET',
      url: '/administrados',
      params: cleanQueryParams({ search, limit, page: 1 }),
    });
  },

  crearAdministrado(payload: CreateAdministradoPayload): Promise<AdministradoResponse> {
    return apiRequest<AdministradoResponse>({
      method: 'POST',
      url: '/administrados',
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

  listarTiposDocumento(activo = true): Promise<TipoDocumentoResponse[]> {
    return apiRequest<TipoDocumentoResponse[]>({
      method: 'GET',
      url: '/tipos-documento',
      params: cleanQueryParams({ activo }),
    });
  },

  listarLotes(search?: string): Promise<PaginatedResult<LoteResponse>> {
    return apiRequest<PaginatedResult<LoteResponse>>({
      method: 'GET',
      url: '/lotes',
      params: cleanQueryParams({ search, limit: 50, page: 1 }),
    });
  },

  listarAuditoriaExpediente(limit = 30): Promise<PaginatedResult<AuditoriaEventoResponse>> {
    return apiRequest<PaginatedResult<AuditoriaEventoResponse>>({
      method: 'GET',
      url: '/auditoria',
      params: cleanQueryParams({ limit, page: 1 }),
    });
  },
};
