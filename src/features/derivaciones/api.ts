import { apiRequest, cleanQueryParams } from '@/api/client';
import type {
  DerivacionResponse,
  PaginatedResult,
  QueryDerivacionesParams,
  RechazarDerivacionPayload,
} from '@/types/api.types';

export const derivacionesApi = {
  listar(params: QueryDerivacionesParams): Promise<PaginatedResult<DerivacionResponse>> {
    return apiRequest<PaginatedResult<DerivacionResponse>>({
      method: 'GET',
      url: '/derivaciones',
      params: cleanQueryParams(params),
    });
  },

  recibir(id: string): Promise<DerivacionResponse> {
    return apiRequest<DerivacionResponse>({
      method: 'PATCH',
      url: `/derivaciones/${id}/recibir`,
    });
  },

  rechazar(id: string, payload: RechazarDerivacionPayload): Promise<DerivacionResponse> {
    return apiRequest<DerivacionResponse>({
      method: 'PATCH',
      url: `/derivaciones/${id}/rechazar`,
      data: payload,
    });
  },
};
