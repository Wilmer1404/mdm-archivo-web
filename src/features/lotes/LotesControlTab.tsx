import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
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
import { DepartamentoCascadeSelect } from '@/components/ui/DepartamentoCascadeSelect';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PermissionGate } from '@/features/auth/PermissionGate';
import type { EstadoLote, LoteResponse } from '@/types/api.types';
import { formatNumber } from '@/utils/format';
import { lotesApi } from './api';
import { LoteFormModal } from './LoteFormModal';

interface LotesControlTabProps {
  onGoToCarga: (loteId: string) => void;
}

function parseValidYear(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!/^\d{4}$/.test(trimmed)) return undefined;
  const num = Number(trimmed);
  if (num < 1990 || num > 2100) return undefined;
  return num;
}

export function LotesControlTab({ onGoToCarga }: LotesControlTabProps) {
  const [page, setPage] = useState(1);
  const [anioInput, setAnioInput] = useState('');
  const [departamentoId, setDepartamentoId] = useState<number | ''>('');
  const [estado, setEstado] = useState<'' | EstadoLote>('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLote, setEditingLote] = useState<LoteResponse | null>(null);

  const parsedAnio = useMemo(() => parseValidYear(anioInput), [anioInput]);

  const queryParams = useMemo(
    () => ({
      page,
      limit: 12,
      ...(parsedAnio !== undefined ? { anioDocumental: parsedAnio } : {}),
      ...(departamentoId !== '' ? { departamentoId } : {}),
      ...(estado !== '' ? { estado } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [page, parsedAnio, departamentoId, estado, search],
  );

  const lotesQuery = useQuery({
    queryKey: ['lotes', 'list', queryParams],
    queryFn: () => lotesApi.listar(queryParams),
    placeholderData: (prev) => prev,
  });

  const hasFilters =
    anioInput.trim() !== '' || departamentoId !== '' || estado !== '' || search.trim() !== '';

  function clearFilters() {
    setAnioInput('');
    setDepartamentoId('');
    setEstado('');
    setSearch('');
    setPage(1);
  }

  return (
    <div className="space-y-5">
      {/* Cabecera de la pestaña */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Lotes de Digitalización Histórica
          </h2>
          <p className="text-xs text-slate-500">
            Control de cajas físicas e inventario digitalizado del archivo municipal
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

      {/* Barra de filtros con Año libre + Cascada Gerencia / Subgerencia */}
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
            <input
              type="number"
              min={1990}
              max={2100}
              value={anioInput}
              onChange={(e) => {
                setAnioInput(e.target.value);
                setPage(1);
              }}
              placeholder="Año (Todos)"
              className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <DepartamentoCascadeSelect
            value={departamentoId}
            onChange={(nextId) => {
              setDepartamentoId(nextId);
              setPage(1);
            }}
            layout="inline"
          />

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
              : 'Crea el primer lote físico para organizar la digitalización de documentos.'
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
          <div className="w-full overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Código de Lote
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Ubicación Física
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Año
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Departamento
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Documentos
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Responsable
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Estado
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-xs">
                {lotesQuery.data.items.map((lote) => {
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

                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-700">
                        {formatNumber(lote.totalProcesado)} docs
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
