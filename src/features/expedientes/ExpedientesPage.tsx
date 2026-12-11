import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  Eye,
  FilterX,
  FolderOpen,
  Hourglass,
  Loader2,
  ScanText,
  Send,
  AlertCircle,
  X,
} from 'lucide-react';
import { getErrorMessage } from '@/api/errors';
import {
  Badge,
  EstadoExpedienteBadge,
  getDepartamentoVariant,
} from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormatBadge } from '@/components/ui/FormatBadge';
import { OcrStatusBadge, resolveExpedienteOcrState } from '@/components/ui/OcrStatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { PermissionGate } from '@/features/auth/PermissionGate';
import type { EstadoExpediente, ExpedienteListItem } from '@/types/api.types';
import { formatNumber } from '@/utils/format';
import { DerivarModal } from './DerivarModal';
import { useDepartamentos, useExpedientesKpi, useExpedientesList } from './hooks';

const currentYear = new Date().getFullYear();
const FILTER_YEARS = Array.from({ length: 7 }, (_, i) => currentYear - i);

const FORMATO_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'pdf', label: 'PDF' },
  { value: 'docx', label: 'DOCX' },
  { value: 'xlsx', label: 'XLSX' },
  { value: 'pptx', label: 'PPTX' },
  { value: 'jpg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
  { value: 'tiff', label: 'TIFF' },
];

const ESTADO_OPTIONS: { value: '' | EstadoExpediente; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'REGISTRADO', label: 'Registrado' },
  { value: 'EN_TRAMITE', label: 'En Trámite' },
  { value: 'OBSERVADO', label: 'Observado' },
  { value: 'APROBADO', label: 'Aprobado' },
  { value: 'ARCHIVADO', label: 'Archivado' },
  { value: 'ANULADO', label: 'Anulado' },
];

export function ExpedientesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlLoteId = searchParams.get('loteId') ?? '';
  const urlLoteCodigo = searchParams.get('loteCodigo') ?? '';

  const [page, setPage] = useState(1);
  const [anio, setAnio] = useState<number | ''>('');
  const [departamentoId, setDepartamentoId] = useState<number | ''>('');
  const [estado, setEstado] = useState<'' | EstadoExpediente>('');
  const [extension, setExtension] = useState('');
  const [derivarTarget, setDerivarTarget] = useState<ExpedienteListItem | null>(null);

  useEffect(() => {
    setPage(1);
  }, [urlLoteId]);

  const queryParams = useMemo(
    () => ({
      page,
      limit: 15,
      ...(anio !== '' ? { anio } : {}),
      ...(departamentoId !== '' ? { departamentoId } : {}),
      ...(estado !== '' ? { estado } : {}),
      ...(extension !== '' ? { extension } : {}),
      ...(urlLoteId ? { loteId: urlLoteId } : {}),
    }),
    [page, anio, departamentoId, estado, extension, urlLoteId],
  );

  const { data: kpi, isLoading: kpiLoading } = useExpedientesKpi();
  const { data: departamentos = [] } = useDepartamentos();
  const {
    data: expedientesPage,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useExpedientesList(queryParams);

  const hasFilters =
    anio !== '' || departamentoId !== '' || estado !== '' || extension !== '' || urlLoteId !== '';

  function clearLoteFilter() {
    const next = new URLSearchParams(searchParams);
    next.delete('loteId');
    next.delete('loteCodigo');
    setSearchParams(next);
    setPage(1);
  }

  function clearFilters() {
    setAnio('');
    setDepartamentoId('');
    setEstado('');
    setExtension('');
    if (urlLoteId) {
      clearLoteFilter();
    }
    setPage(1);
  }

  const porcentajeLegibles = useMemo(() => {
    if (!kpi || kpi.totalDocumentos === 0) return '0.0';
    return ((kpi.documentosIndexados / kpi.totalDocumentos) * 100).toFixed(1);
  }, [kpi]);

  const porcentajeLotes = Math.min(100, Math.max(0, Math.round(kpi?.porcentajeAvanceLotes ?? 0)));

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Bandeja de Expedientes
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Repositorio centralizado de expedientes administrativos y acervo histórico digitalizado
          (2021-2026)
        </p>
      </div>

      {/* 4 Tarjetas KPI */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Expedientes</span>
            <FolderOpen className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {kpiLoading ? '—' : formatNumber(kpi?.totalExpedientesActivos ?? 0)}
            </span>
            <span className="text-xs font-medium text-slate-500">Acervo activo</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Documentos Indexados OCR</span>
            <ScanText className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {kpiLoading ? '—' : formatNumber(kpi?.documentosIndexados ?? 0)}
            </span>
            <span className="text-xs font-semibold text-emerald-600">
              {kpiLoading ? '' : `${porcentajeLegibles}% legibles`}
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">En Cola de Procesamiento</span>
            <Hourglass className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {kpiLoading ? '—' : formatNumber(kpi?.documentosPendientesOProcesando ?? 0)}
            </span>
            <span className="text-xs font-medium text-amber-600">
              {kpi && kpi.documentosErrorOcr > 0
                ? `${kpi.documentosErrorOcr} con error`
                : 'OCR en curso'}
            </span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Lotes Históricos 2021-2026
            </span>
            <Archive className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {kpiLoading ? '—' : `${porcentajeLotes}%`}
            </span>
            <span className="text-xs font-medium text-slate-500">completado</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1D4ED8] transition-all duration-500"
              style={{ width: `${porcentajeLotes}%` }}
            />
          </div>
        </div>
      </section>

      {/* Barra de filtros en una sola línea */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Año</span>
            <select
              value={anio}
              onChange={(e) => {
                setAnio(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">2021 - {currentYear} (Todos)</option>
              {FILTER_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Departamento:</span>
            <select
              value={departamentoId}
              onChange={(e) => {
                setDepartamentoId(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="max-w-[220px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Todos</option>
              {departamentos.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.sigla} — {dept.nombre}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Estado</span>
            <select
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value as '' | EstadoExpediente);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {ESTADO_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Formato</span>
            <select
              value={extension}
              onChange={(e) => {
                setExtension(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {FORMATO_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {urlLoteId && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
              <Archive className="h-3.5 w-3.5" />
              Lote: {urlLoteCodigo || urlLoteId.slice(0, 8)}
              <button
                type="button"
                onClick={clearLoteFilter}
                aria-label="Quitar filtro de lote"
                className="rounded-full p-0.5 hover:bg-blue-100"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasFilters}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
        >
          <FilterX className="h-3.5 w-3.5" />
          Limpiar filtros
        </button>
      </section>

      {/* Tabla principal */}
      {isError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-10 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="mt-2 text-sm font-semibold text-rose-800">
            No se pudieron cargar los expedientes
          </p>
          <p className="mt-1 text-xs text-rose-600">{getErrorMessage(error)}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Reintentar
          </button>
        </div>
      ) : isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
          <p className="mt-3 text-xs font-medium text-slate-500">
            Cargando bandeja de expedientes...
          </p>
        </div>
      ) : !expedientesPage || expedientesPage.items.length === 0 ? (
        <EmptyState
          title="No se encontraron expedientes"
          description={
            hasFilters
              ? 'No hay expedientes que coincidan con los filtros seleccionados. Intenta limpiar los criterios.'
              : 'Aún no existen expedientes registrados en tu ámbito departamental.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Restablecer filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="relative overflow-x-auto">
            {isFetching && (
              <div className="absolute right-3 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
                <Loader2 className="h-3 w-3 animate-spin" />
                Actualizando
              </div>
            )}

            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    N° Expediente
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Asunto y Administrado
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Departamentos
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Documentos
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Estado OCR
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {expedientesPage.items.map((exp) => {
                  const ocrState = resolveExpedienteOcrState(
                    exp.resumenOcr,
                    exp.totalDocumentos,
                  );

                  return (
                    <tr
                      key={exp.id}
                      className="hover:bg-slate-50/70 transition-colors align-top"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <Link
                          to={`/expedientes/${exp.id}`}
                          className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline"
                        >
                          {exp.codigoExpediente}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-slate-400">Año {exp.anio}</p>
                      </td>

                      <td className="max-w-sm px-4 py-3.5">
                        <Link
                          to={`/expedientes/${exp.id}`}
                          className="line-clamp-2 text-xs font-semibold text-slate-900 hover:text-[#1D4ED8]"
                        >
                          {exp.asunto}
                        </Link>
                        <p className="mt-1 truncate text-[11px] text-slate-500">
                          {exp.administrado
                            ? `${exp.administrado.nombreRazonSocial} · ${exp.administrado.tipoDocumento} ${exp.administrado.numeroDocumento}`
                            : exp.foliosTotales > 0
                              ? `${exp.foliosTotales} folios registrados`
                              : 'Trámite interno municipal'}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5 max-w-[220px]">
                          {exp.departamentos.map((dept) => (
                            <Badge
                              key={dept.id}
                              variant={getDepartamentoVariant(dept.id)}
                              className="text-[11px] px-2 py-0.5"
                            >
                              {dept.nombre}
                            </Badge>
                          ))}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-700">
                          {exp.totalDocumentos}{' '}
                          {exp.totalDocumentos === 1 ? 'archivo' : 'archivos'}
                        </p>
                        {exp.extensiones.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {exp.extensiones.map((ext) => (
                              <FormatBadge key={ext} extension={ext} size="xs" />
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <OcrStatusBadge estado={ocrState} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <EstadoExpedienteBadge estado={exp.estado} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/expedientes/${exp.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500" />
                            Ver
                          </Link>

                          <PermissionGate permission="derivaciones.enviar">
                            <button
                              type="button"
                              onClick={() => setDerivarTarget(exp)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/50 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-blue-50 transition-colors"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Derivar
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
            page={expedientesPage.meta.page}
            totalPages={expedientesPage.meta.totalPages}
            total={expedientesPage.meta.total}
            limit={expedientesPage.meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Modal Derivar */}
      <DerivarModal
        open={derivarTarget !== null}
        onClose={() => setDerivarTarget(null)}
        expediente={
          derivarTarget
            ? {
                id: derivarTarget.id,
                codigoExpediente: derivarTarget.codigoExpediente,
                asunto: derivarTarget.asunto,
              }
            : null
        }
      />
    </div>
  );
}
