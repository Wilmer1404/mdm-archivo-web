import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  Loader2,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Badge, getDepartamentoVariant } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { useAuth } from '@/features/auth/AuthContext';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { useDepartamentos } from '@/features/expedientes/hooks';
import type {
  BandejaDerivaciones,
  DerivacionResponse,
  EstadoDerivacion,
} from '@/types/api.types';
import { formatDateTime } from '@/utils/format';
import { derivacionesApi } from './api';
import { NewDerivacionFlowModal } from './NewDerivacionFlowModal';
import { RejectDerivacionModal } from './RejectDerivacionModal';

type DerivacionesTab = 'recibidos' | 'enviados' | 'todos';

export function DerivacionesPage() {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();
  const { data: departamentos = [] } = useDepartamentos();

  const [activeTab, setActiveTab] = useState<DerivacionesTab>('recibidos');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [departamentoId, setDepartamentoId] = useState<number | ''>('');
  const [estadoFilter, setEstadoFilter] = useState<'' | EstadoDerivacion>('');

  const [rejectTarget, setRejectTarget] = useState<DerivacionResponse | null>(null);
  const [newFlowOpen, setNewFlowOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  // Contadores reales de pestañas
  const recibidosCountQuery = useQuery({
    queryKey: ['derivaciones', 'count-recibidos'],
    queryFn: () =>
      derivacionesApi.listar({ bandeja: 'recibidos', estado: 'ENVIADO', page: 1, limit: 1 }),
    staleTime: 20_000,
  });

  const enviadosCountQuery = useQuery({
    queryKey: ['derivaciones', 'count-enviados'],
    queryFn: () => derivacionesApi.listar({ bandeja: 'enviados', page: 1, limit: 1 }),
    staleTime: 20_000,
  });

  const effectiveEstado: EstadoDerivacion | undefined =
    activeTab === 'recibidos'
      ? estadoFilter || 'ENVIADO'
      : estadoFilter || undefined;

  const queryParams = useMemo(
    () => ({
      bandeja: activeTab as BandejaDerivaciones,
      page,
      limit: 15,
      ...(effectiveEstado ? { estado: effectiveEstado } : {}),
      ...(departamentoId !== '' ? { departamentoId } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    }),
    [activeTab, page, effectiveEstado, departamentoId, debouncedSearch],
  );

  const listQuery = useQuery({
    queryKey: ['derivaciones', 'list', queryParams],
    queryFn: () => derivacionesApi.listar(queryParams),
    placeholderData: (prev) => prev,
  });

  const recibirMutation = useMutation({
    mutationFn: (id: string) => derivacionesApi.recibir(id),
    onSuccess: (updated) => {
      toast.success(
        `Expediente ${updated.expediente.codigoExpediente} recepcionado en ${updated.departamentoDestino.sigla}`,
      );
      void queryClient.invalidateQueries({ queryKey: ['derivaciones'] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const userDeptIds = useMemo(
    () => new Set((user?.departamentos ?? []).map((d) => d.id)),
    [user?.departamentos],
  );
  const isGlobalRole =
    user?.rol.codigo === 'ADMIN' || user?.rol.codigo === 'ARCHIVO_CENTRAL';

  function canActOnDerivacion(der: DerivacionResponse): boolean {
    if (der.estado !== 'ENVIADO') return false;
    if (!hasPermission('derivaciones.recibir')) return false;
    return isGlobalRole || userDeptIds.has(der.departamentoDestino.id);
  }

  function switchTab(next: DerivacionesTab) {
    setActiveTab(next);
    setEstadoFilter('');
    setPage(1);
  }

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Derivaciones Multidepartamentales
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Control de pases y acceso compartido entre gerencias
          </p>
        </div>

        <PermissionGate permission="derivaciones.enviar">
          <button
            type="button"
            onClick={() => setNewFlowOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1E40AF] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Nueva Derivación
          </button>
        </PermissionGate>
      </div>

      {/* 3 Pestañas con contadores reales */}
      <div className="flex flex-wrap border-b border-slate-200 gap-6">
        <button
          type="button"
          onClick={() => switchTab('recibidos')}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
            activeTab === 'recibidos'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Recibidos Pendientes
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              activeTab === 'recibidos'
                ? 'bg-blue-100 text-[#1D4ED8]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {recibidosCountQuery.data?.meta.total ?? 0}
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('enviados')}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
            activeTab === 'enviados'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Enviados por mi Área
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
            {enviadosCountQuery.data?.meta.total ?? 0}
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('todos')}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
            activeTab === 'todos'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Historial Completo
        </button>
      </div>

      {/* Barra de filtros */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código de expediente o asunto..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span>Área Origen / Destino</span>
            <select
              value={departamentoId}
              onChange={(e) => {
                setDepartamentoId(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="max-w-[210px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="">Todas las áreas</option>
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.sigla} — {d.nombre}
                </option>
              ))}
            </select>
          </label>

          {activeTab !== 'recibidos' && (
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span>Estado</span>
              <select
                value={estadoFilter}
                onChange={(e) => {
                  setEstadoFilter(e.target.value as '' | EstadoDerivacion);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
              >
                <option value="">Todos</option>
                <option value="ENVIADO">Pendiente de Recepción</option>
                <option value="RECIBIDO">Recibido</option>
                <option value="RECHAZADO">Rechazado</option>
              </select>
            </label>
          )}
        </div>
      </section>

      {/* Tabla paginada */}
      {listQuery.isError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-10 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="mt-2 text-sm font-semibold text-rose-800">
            Error al cargar las derivaciones
          </p>
          <p className="mt-1 text-xs text-rose-600">{getErrorMessage(listQuery.error)}</p>
        </div>
      ) : listQuery.isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
          <p className="mt-2 text-xs text-slate-500">Cargando bandeja de derivaciones...</p>
        </div>
      ) : !listQuery.data || listQuery.data.items.length === 0 ? (
        <EmptyState
          title="No hay derivaciones en esta bandeja"
          description={
            activeTab === 'recibidos'
              ? 'No tienes expedientes pendientes de recepción en este momento.'
              : 'No se encontraron registros con los filtros aplicados.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="w-full overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Expediente
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Ruta de Derivación
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Enviado por y Fecha
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Proveído / Observación
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Estado
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Acciones Rápidas
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white align-top">
                {listQuery.data.items.map((der) => {
                  const actionable = canActOnDerivacion(der);
                  return (
                    <tr key={der.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="max-w-[210px] px-4 py-3.5">
                        <Link
                          to={`/expedientes/${der.expediente.id}`}
                          className="font-bold text-[#1D4ED8] hover:underline"
                        >
                          {der.expediente.codigoExpediente}
                        </Link>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">
                          {der.expediente.asunto}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5 max-w-[250px]">
                          <Badge variant={getDepartamentoVariant(der.departamentoOrigen.id)}>
                            {der.departamentoOrigen.nombre}
                          </Badge>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <Badge variant={getDepartamentoVariant(der.departamentoDestino.id)}>
                            {der.departamentoDestino.nombre}
                          </Badge>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="font-semibold text-slate-800">
                          {der.usuarioEnvia.nombres} {der.usuarioEnvia.apellidos}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateTime(der.fechaEnvio)}
                        </p>
                      </td>

                      <td className="max-w-xs px-4 py-3.5 text-slate-600">
                        <p className="line-clamp-3 leading-relaxed">
                          {der.observacion || 'Sin proveído registrado'}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        {der.estado === 'ENVIADO' ? (
                          <Badge variant="amber">Pendiente de Recepción</Badge>
                        ) : der.estado === 'RECIBIDO' ? (
                          <Badge variant="emerald">Recibido</Badge>
                        ) : (
                          <Badge variant="rose">Rechazado</Badge>
                        )}
                        {der.fechaRecepcion && (
                          <p className="mt-1 text-[10px] text-slate-400">
                            {formatDateTime(der.fechaRecepcion)}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {actionable ? (
                            <>
                              <button
                                type="button"
                                disabled={recibirMutation.isPending}
                                onClick={() => recibirMutation.mutate(der.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Recibir
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectTarget(der)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                              >
                                <X className="h-3.5 w-3.5" />
                                Rechazar
                              </button>
                              <Link
                                to={`/expedientes/${der.expediente.id}`}
                                title="Ver Expediente"
                                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Link>
                            </>
                          ) : (
                            <Link
                              to={`/expedientes/${der.expediente.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5 text-slate-500" />
                              Ver Expediente
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={listQuery.data.meta.page}
            totalPages={listQuery.data.meta.totalPages}
            total={listQuery.data.meta.total}
            limit={listQuery.data.meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      <RejectDerivacionModal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        derivacion={rejectTarget}
      />

      <NewDerivacionFlowModal open={newFlowOpen} onClose={() => setNewFlowOpen(false)} />
    </div>
  );
}
