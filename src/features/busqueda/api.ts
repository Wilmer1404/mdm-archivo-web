import { apiRequest, cleanQueryParams } from '@/api/client';
import type { BusquedaResponse, QueryBusquedaParams } from '@/types/api.types';

export const busquedaApi = {
  buscar(params: QueryBusquedaParams): Promise<BusquedaResponse> {
    return apiRequest<BusquedaResponse>({
      method: 'GET',
      url: '/busqueda',
      params: cleanQueryParams(params),
    });
  },
};
