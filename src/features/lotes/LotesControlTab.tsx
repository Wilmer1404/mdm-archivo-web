import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Archive,
  FilterX,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { getErrorMessage } from '@/api/errors';
import { Badge, EstadoLoteBadge, getDepartamentoVariant } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { useDepartamentos } from '@/features/expedientes/hooks';
import type { EstadoLote, LoteResponse } from '@/types/api.types';
import { formatNumber } from '@/utils/format';
import { lotesApi } from './api';
import { LoteFormModal } from './LoteFormModal';

const CAMPANA_ANIOS = [2021, 2022, 2023, 2024, 2025, 2026];

interface LotesControlTabProps {
  onGoToCarga: (loteId: string) => void;
}

export function LotesControlTab({ onGoToCarga }: LotesControlTabProps) {
  const [page, setPage] = useState(1);
  const [anioDocumental, setAnioDocumental] = useState<number | ''>('');
  const [departamentoId, setDepartamentoId] = useState<number | ''>('');
  const [estado, setEstado] = useState<'' | EstadoLote>('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLote, setEditingLote] = useState<LoteResponse | null>(null);

  const { data: departamentos = [] } = useDepartamentos();

  const resumenQuery = useQuery({
    queryKey: ['lotes', 'resumen-campana'],
    queryFn: () => lotesApi.obtenerResumenCampana(),
    staleTime: 30_000,
  });

  const queryParams = useMemo(
    () => ({
      page,
      limit: 12,
      ...(anioDocumental !== '' ? { anioDocumental } : {}),
      ...(departamentoId !== '' ? { departamentoId } : {}),
      ...(estado !== '' ? { estado } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [page, anioDocumental, departamentoId, estado, search],
  );

  const lotesQuery = useQuery({
    queryKey: ['lotes', 'list', queryParams],
    queryFn: () => lotesApi.listar(queryParams),
    placeholderData: (prev) => prev,
  });

  const hasFilters =
    anioDocumental !== '' || departamentoId !== '' || estado !== '' || search.trim() !== '';

  function clearFilters() {
    setAnioDocumental('');
    setDepartamentoId('');
    setEstado('');
    setSearch('');
    setPage(1);
  }

  const resumen = resumenQuery.data;
  const porcentajeGlobal = Math.min(100, Math.max(0, Math.round(resumen?.porcentajeGlobal ?? 0)));

  const aniosCards = useMemo(() => {
    const byYear = new Map((resumen?.porAnio ?? []).map((item) => [item.anioDocumental, item]));
    const yearsSet = new Set<number>([...CAMPANA_ANIOS, ...byYear.keys()]);
    return Array.from(yearsSet)
      .sort((a, b) => a - b)
      .map((year) => {
        const entry = byYear.get(year);
        return {
          anio: year,
          porcentaje: entry ? Math.round(entry.porcentajeAvance) : 0,
          totalLotes: entry?.totalLotes ?? 0,
          cerrados: entry?.lotesCerradosOVerificados ?? 0,
        };
      });
  }, [resumen]);

  return (
    <div className="space-y-5">
      {/* Cabecera de la pestaña */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Lotes de Digitalización Histórica
          </h2>
          <p className="text-xs text-slate-500">
            Control de cajas físicas e inventario digitalizado · Campaña 5 Años (2021-2026)
          </p>
        </div>

        <PermissionGate permission="lotes.crear">
          <button
            type="button"
            onClick={() => {
              setEditingLote(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1E40AF] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Crear Nuevo Lote Físico
          </button>
        </PermissionGate>
      </div>

      {/* Tarjeta de Avance Global de Digitalización Histórica */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Archive className="h-4 w-4 text-[#1D4ED8]" />
            <h3 className="text-sm font-bold text-slate-900">
              Avance Global de Digitalización Histórica:{' '}
              <span className="text-[#1D4ED8]">
                {resumenQuery.isLoading ? '—' : `${porcentajeGlobal}%`}
              </span>
            </h3>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {resumenQuery.isLoading
              ? 'Calculando campaña...'
              : `${formatNumber(resumen?.lotesCerradosOVerificados ?? 0)} de ${formatNumber(
                  resumen?.totalLotes ?? 0,
                )} cajas físicas cerradas/verificadas`}
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#1D4ED8] transition-all duration-500"
            style={{ width: `${porcentajeGlobal}%` }}
          />
        </div>

        {/* Grilla horizontal de mini tarjetas por año */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {aniosCards.map((card) => {
            const isComplete = card.porcentaje >= 100 && card.totalLotes > 0;
            const isSelected = anioDocumental === card.anio;
            return (
              <button
                key={card.anio}
                type="button"
                onClick={() => {
                  setAnioDocumental((prev) => (prev === card.anio ? '' : card.anio));
                  setPage(1);
                }}
                className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#1D4ED8] bg-blue-50/70 ring-1 ring-[#1D4ED8]/30'
                    : isComplete
                      ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-300'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-slate-800">{card.anio}</p>
                  <p className="text-[10px] text-slate-500">
                    {card.totalLotes} {card.totalLotes === 1 ? 'lote' : 'lotes'}
                  </p>
                </div>
                <span
                  className={`text-sm font-bold ${
                    isComplete
                      ? 'text-emerald-700'
                      : card.porcentaje > 0
                        ? 'text-[#1D4ED8]'
                        : 'text-slate-400'
                  }`}
                >
                  {card.porcentaje}%
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Barra de filtros */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar código o ubicación..."
              className="w-52 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span>Año</span>
            <select
              value={anioDocumental}
              onChange={(e) => {
                setAnioDocumental(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="">Todos</option>
              {CAMPANA_ANIOS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span>Departamento</span>
            <select
              value={departamentoId}
              onChange={(e) => {
                setDepartamentoId(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="max-w-[200px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="">Todos</option>
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.sigla} — {d.nombre}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span>Estado</span>
            <select
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value as '' | EstadoLote);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="">Todos</option>
              <option value="ABIERTO">Abierto</option>
              <option value="EN_PROCESO">En Proceso</option>
              <option value="CERRADO">Cerrado</option>
              <option value="VERIFICADO">Verificado</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasFilters}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
        >
          <FilterX className="h-3.5 w-3.5" />
          Limpiar
        </button>
      </section>

      {/* Tabla paginada de lotes */}
      {lotesQuery.isError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-10 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="mt-2 text-sm font-semibold text-rose-800">
            No se pudieron cargar los lotes de digitalización
          </p>
          <p className="mt-1 text-xs text-rose-600">{getErrorMessage(lotesQuery.error)}</p>
        </div>
      ) : lotesQuery.isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-14">
          <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
          <p className="mt-2 text-xs text-slate-500">Cargando inventario de lotes...</p>
        </div>
      ) : !lotesQuery.data || lotesQuery.data.items.length === 0 ? (
        <EmptyState
          title="No se encontraron lotes físicos"
          description={
            hasFilters
              ? 'No hay lotes que coincidan con los filtros actuales.'
              : 'Crea el primer lote físico para organizar la campaña de digitalización histórica.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Limpiar filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Código de Lote
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Ubicación Física
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Año
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Departamento
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Progreso
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Responsable
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-xs">
                {lotesQuery.data.items.map((lote) => {
                  const pct = Math.min(100, Math.max(0, Math.round(lote.porcentajeAvance)));
                  const canLoad = lote.estado === 'ABIERTO' || lote.estado === 'EN_PROCESO';
                  return (
                    <tr key={lote.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="font-bold text-[#1D4ED8]">{lote.codigoLote}</span>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {lote.totalExpedientes}{' '}
                          {lote.totalExpedientes === 1 ? 'expediente' : 'expedientes'}
                        </p>
                      </td>

                      <td className="max-w-xs px-4 py-3.5 text-slate-700">
                        <span className="line-clamp-2">
                          {lote.ubicacionFisica || 'Sin ubicación registrada'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-700">
                        {lote.anioDocumental}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        {lote.departamento ? (
                          <Badge variant={getDepartamentoVariant(lote.departamento.id)}>
                            {lote.departamento.nombre}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">General</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="w-32 space-y-1">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 100 ? 'bg-emerald-600' : 'bg-[#1D4ED8]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {formatNumber(lote.totalProcesado)} / {formatNumber(lote.totalEstimado)}{' '}
                            docs
                          </p>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        {lote.responsable.nombres} {lote.responsable.apellidos}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <EstadoLoteBadge estado={lote.estado} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {canLoad && (
                            <PermissionGate permission="documentos.subir">
                              <button
                                type="button"
                                onClick={() => onGoToCarga(lote.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                              >
                                <Upload className="h-3.5 w-3.5" />
                                Cargar
                              </button>
                            </PermissionGate>
                          )}

                          <Link
                            to={`/expedientes?loteId=${lote.id}&loteCodigo=${encodeURIComponent(
                              lote.codigoLote,
                            )}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <FolderOpen className="h-3.5 w-3.5 text-slate-500" />
                            Expedientes
                          </Link>

                          <PermissionGate permission="lotes.editar">
                            <button
                              type="button"
                              title="Editar lote / Cambiar estado"
                              onClick={() => {
                                setEditingLote(lote);
                                setModalOpen(true);
                              }}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#1D4ED8] transition-colors"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </PermissionGate>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={lotesQuery.data.meta.page}
            totalPages={lotesQuery.data.meta.totalPages}
            total={lotesQuery.data.meta.total}
            limit={lotesQuery.data.meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      <LoteFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingLote(null);
        }}
        lote={editingLote}
      />
    </div>
  );
}
