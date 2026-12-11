import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import type {
  AsignarDepartamentoExpedientePayload,
  CreateAdministradoPayload,
  CreateEtiquetaPayload,
  CreateExpedientePayload,
  DerivarExpedientePayload,
  QueryExpedientesParams,
  UpdateExpedientePayload,
} from '@/types/api.types';
import { catalogosApi, expedientesApi } from './api';

export const expedientesKeys = {
  all: ['expedientes'] as const,
  kpi: () => [...expedientesKeys.all, 'kpi'] as const,
  list: (params: QueryExpedientesParams) => [...expedientesKeys.all, 'list', params] as const,
  detail: (id: string) => [...expedientesKeys.all, 'detail', id] as const,
  derivaciones: (id: string) => [...expedientesKeys.all, 'derivaciones', id] as const,
};

export const catalogosKeys = {
  departamentos: ['departamentos'] as const,
  departamentosArbol: ['departamentos', 'arbol'] as const,
  administrados: (search: string) => ['administrados', search] as const,
  etiquetas: ['etiquetas'] as const,
  tiposDocumento: ['tipos-documento'] as const,
  lotes: ['lotes'] as const,
};

export function useExpedientesKpi(enabled = true) {
  return useQuery({
    queryKey: expedientesKeys.kpi(),
    queryFn: () => expedientesApi.obtenerResumenKpi(),
    enabled,
    staleTime: 30_000,
  });
}

export function useExpedientesList(params: QueryExpedientesParams) {
  return useQuery({
    queryKey: expedientesKeys.list(params),
    queryFn: () => expedientesApi.listar(params),
    placeholderData: (prev) => prev,
  });
}

export function useExpedienteDetail(id: string | undefined) {
  return useQuery({
    queryKey: expedientesKeys.detail(id ?? ''),
    queryFn: () => expedientesApi.obtenerPorId(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      const hasProcessing = data.documentos.some(
        (doc) => doc.estadoIndexacion === 'PENDIENTE' || doc.estadoIndexacion === 'PROCESANDO',
      );
      return hasProcessing ? 4000 : false;
    },
  });
}

export function useExpedienteDerivaciones(expedienteId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: expedientesKeys.derivaciones(expedienteId ?? ''),
    queryFn: () => expedientesApi.listarDerivaciones(expedienteId!),
    enabled: Boolean(expedienteId) && enabled,
  });
}

export function useDepartamentos(enabled = true) {
  const { hasPermission } = useAuth();
  return useQuery({
    queryKey: catalogosKeys.departamentos,
    queryFn: () => catalogosApi.listarDepartamentos(true),
    enabled: enabled && hasPermission('departamentos.ver'),
    staleTime: 5 * 60_000,
  });
}

export function useDepartamentosArbol(enabled = true) {
  const { hasPermission } = useAuth();
  return useQuery({
    queryKey: catalogosKeys.departamentosArbol,
    queryFn: () => catalogosApi.obtenerArbolDepartamentos(),
    enabled: enabled && hasPermission('departamentos.ver'),
    staleTime: 5 * 60_000,
  });
}

export function useEtiquetas(enabled = true) {
  const { hasPermission } = useAuth();
  return useQuery({
    queryKey: catalogosKeys.etiquetas,
    queryFn: () => catalogosApi.listarEtiquetas(),
    enabled: enabled && hasPermission('expedientes.ver'),
    staleTime: 5 * 60_000,
  });
}

export function useTiposDocumento(enabled = true) {
  const { hasPermission } = useAuth();
  return useQuery({
    queryKey: catalogosKeys.tiposDocumento,
    queryFn: () => catalogosApi.listarTiposDocumento(true),
    enabled: enabled && hasPermission('documentos.ver'),
    staleTime: 5 * 60_000,
  });
}

export function useLotesCatalogo(enabled = true) {
  const { hasPermission } = useAuth();
  return useQuery({
    queryKey: catalogosKeys.lotes,
    queryFn: () => catalogosApi.listarLotes(),
    enabled: enabled && hasPermission('lotes.ver'),
    staleTime: 2 * 60_000,
  });
}

export function useAdministradosSearch(search: string, enabled = true) {
  const { hasPermission } = useAuth();
  return useQuery({
    queryKey: catalogosKeys.administrados(search),
    queryFn: () => catalogosApi.buscarAdministrados(search || undefined, 20),
    enabled: enabled && hasPermission('expedientes.ver'),
    staleTime: 30_000,
  });
}

export function useCreateExpedienteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateExpedientePayload) => expedientesApi.crear(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });
    },
  });
}

export function useUpdateExpedienteMutation(expedienteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateExpedientePayload) =>
      expedientesApi.actualizar(expedienteId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.detail(expedienteId) });
    },
  });
}

export function useDerivarExpedienteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      expedienteId,
      payload,
    }: {
      expedienteId: string;
      payload: DerivarExpedientePayload;
    }) => expedientesApi.derivar(expedienteId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });
      void queryClient.invalidateQueries({
        queryKey: expedientesKeys.detail(variables.expedienteId),
      });
      void queryClient.invalidateQueries({
        queryKey: expedientesKeys.derivaciones(variables.expedienteId),
      });
    },
  });
}

export function useAsignarDepartamentoMutation(expedienteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AsignarDepartamentoExpedientePayload) =>
      expedientesApi.asignarDepartamento(expedienteId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.detail(expedienteId) });
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });
    },
  });
}

export function useRemoverDepartamentoMutation(expedienteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (departamentoId: number) =>
      expedientesApi.removerDepartamento(expedienteId, departamentoId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.detail(expedienteId) });
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });
    },
  });
}

export function useCreateAdministradoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAdministradoPayload) => catalogosApi.crearAdministrado(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['administrados'] });
    },
  });
}

export function useCreateEtiquetaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEtiquetaPayload) => catalogosApi.crearEtiqueta(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.etiquetas });
    },
  });
}
