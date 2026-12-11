import { apiRequest, cleanQueryParams } from '@/api/client';
import type {
  AuditoriaEventoResponse,
  ColaOcrItemResponse,
  OcrResumenResponse,
  PaginatedResult,
  QueryAuditoriaParams,
  QueryColaOcrParams,
  ReprocesarFallidosResponse,
  ReprocesarOcrResponse,
} from '@/types/api.types';

export const auditoriaOcrApi = {
  listarAuditoria(
    params: QueryAuditoriaParams,
  ): Promise<PaginatedResult<AuditoriaEventoResponse>> {
    return apiRequest<PaginatedResult<AuditoriaEventoResponse>>({
      method: 'GET',
      url: '/auditoria',
      params: cleanQueryParams(params),
    });
  },

  obtenerResumenOcr(): Promise<OcrResumenResponse> {
    return apiRequest<OcrResumenResponse>({
      method: 'GET',
      url: '/ocr/resumen',
    });
  },

  listarColaOcr(params: QueryColaOcrParams): Promise<PaginatedResult<ColaOcrItemResponse>> {
    return apiRequest<PaginatedResult<ColaOcrItemResponse>>({
      method: 'GET',
      url: '/ocr/cola',
      params: cleanQueryParams(params),
    });
  },

  reprocesarDocumento(documentoId: string): Promise<ReprocesarOcrResponse> {
    return apiRequest<ReprocesarOcrResponse>({
      method: 'POST',
      url: `/ocr/reprocesar/${documentoId}`,
    });
  },

  reprocesarFallidos(): Promise<ReprocesarFallidosResponse> {
    return apiRequest<ReprocesarFallidosResponse>({
      method: 'POST',
      url: '/ocr/reprocesar-fallidos',
    });
  },
};
