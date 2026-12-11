import { apiRequest, cleanQueryParams } from '@/api/client';
import type {
  CreateLotePayload,
  LoteResponse,
  PaginatedResult,
  QueryLotesParams,
  ResumenCampanaResponse,
  UpdateLotePayload,
} from '@/types/api.types';

export const lotesApi = {
  obtenerResumenCampana(): Promise<ResumenCampanaResponse> {
    return apiRequest<ResumenCampanaResponse>({
      method: 'GET',
      url: '/lotes/resumen-campana',
    });
  },

  listar(params: QueryLotesParams): Promise<PaginatedResult<LoteResponse>> {
    return apiRequest<PaginatedResult<LoteResponse>>({
      method: 'GET',
      url: '/lotes',
      params: cleanQueryParams(params),
    });
  },

  crear(payload: CreateLotePayload): Promise<LoteResponse> {
    return apiRequest<LoteResponse>({
      method: 'POST',
      url: '/lotes',
      data: payload,
    });
  },

  actualizar(id: string, payload: UpdateLotePayload): Promise<LoteResponse> {
    return apiRequest<LoteResponse>({
      method: 'PATCH',
      url: `/lotes/${id}`,
      data: payload,
    });
  },
};
