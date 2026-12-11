import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ExternalLink,
  Eye,
  Loader2,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { getErrorMessage } from '@/api/errors';
import { Badge, getDepartamentoVariant } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormatBadge } from '@/components/ui/FormatBadge';
import { Pagination } from '@/components/ui/Pagination';
import { QuickPreviewModal } from '@/features/documentos/QuickPreviewModal';
import { useExpedientesKpi } from '@/features/expedientes/hooks';
import type { BusquedaItem } from '@/types/api.types';
import { formatBytes, formatNumber } from '@/utils/format';
import { busquedaApi } from './api';
import { HighlightFragment } from './HighlightFragment';

function formatExtensionLabel(ext: string): string {
  const lower = ext.toLowerCase();
  if (lower === 'pdf') return 'PDF';
  if (lower === 'docx' || lower === 'doc') return 'Word (DOCX)';
  if (lower === 'xlsx' || lower === 'xls') return 'Excel (XLSX)';
  if (lower === 'pptx' || lower === 'ppt') return 'PowerPoint (PPTX)';
  if (['jpg', 'jpeg', 'png', 'tiff', 'tif', 'webp'].includes(lower)) {
    return `Imagen (${lower.toUpperCase()})`;
  }
  return lower.toUpperCase();
}

export function BusquedaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';

  const [inputValue, setInputValue] = useState(initialQ);
  const [submittedQuery, setSubmittedQuery] = useState(initialQ.trim());
  const [soloOcr, setSoloOcr] = useState(false);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedDepts, setSelectedDepts] = useState<number[]>([]);
  const [selectedExts, setSelectedExts] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [previewItem, setPreviewItem] = useState<BusquedaItem | null>(null);

  const { data: kpi } = useExpedientesKpi();

  useEffect(() => {
    const urlQ = (searchParams.get('q') ?? '').trim();
    if (urlQ !== submittedQuery) {
      setInputValue(urlQ);
      setSubmittedQuery(urlQ);
      setPage(1);
    }
  }, [searchParams, submittedQuery]);

  const anioDesde = useMemo(
    () => (selectedYears.length > 0 ? Math.min(...selectedYears) : undefined),
    [selectedYears],
  );
  const anioHasta = useMemo(
    () => (selectedYears.length > 0 ? Math.max(...selectedYears) : undefined),
    [selectedYears],
  );

  const canSearch = submittedQuery.length >= 2;

  const queryParams = useMemo(
    () => ({
      q: submittedQuery,
      ...(anioDesde !== undefined ? { anioDesde } : {}),
      ...(anioHasta !== undefined ? { anioHasta } : {}),
      ...(selectedDepts.length > 0 ? { departamentoIds: selectedDepts } : {}),
      ...(selectedExts.length > 0 ? { extensiones: selectedExts } : {}),
      ...(soloOcr ? { soloOcr: true } : {}),
      page,
      limit: 15,
    }),
    [submittedQuery, anioDesde, anioHasta, selectedDepts, selectedExts, soloOcr, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['busqueda-fulltext', queryParams],
    queryFn: () => busquedaApi.buscar(queryParams),
    enabled: canSearch,
    placeholderData: (prev) => prev,
  });

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = inputValue.trim();
    setSubmittedQuery(trimmed);
    setPage(1);
    if (trimmed.length > 0) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  }

  function toggleYear(year: number) {
    setSelectedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year],
    );
    setPage(1);
  }

  function toggleDept(deptId: number) {
    setSelectedDepts((prev) =>
      prev.includes(deptId) ? prev.filter((id) => id !== deptId) : [...prev, deptId],
    );
    setPage(1);
  }

  function toggleExt(ext: string) {
    const normalized = ext.toLowerCase();
    setSelectedExts((prev) =>
      prev.includes(normalized)
        ? prev.filter((item) => item !== normalized)
        : [...prev, normalized],
    );
    setPage(1);
  }

  function resetFacets() {
    setSoloOcr(false);
    setSelectedYears([]);
    setSelectedDepts([]);
    setSelectedExts([]);
    setPage(1);
  }

  const hasFacetFilters =
    soloOcr || selectedYears.length > 0 || selectedDepts.length > 0 || selectedExts.length > 0;

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Cabecera + barra de búsqueda grande */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Búsqueda Inteligente Full-Text
          </h1>
          <span className="text-xs font-medium text-slate-500">
            Motor OCR Indexado &bull;{' '}
            <strong className="font-semibold text-slate-800">
              {formatNumber(kpi?.documentosIndexados ?? 0)} documentos
            </strong>
          </span>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#1D4ED8]" />
            <input
              type="search"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ej. licencia funcionamiento mercado central, EXP-2024, resolución alcaldía..."
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <button
            type="submit"
            disabled={inputValue.trim().length < 2}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-7 py-3 text-sm font-semibold text-white shadow-xs hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
          >
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
          </button>
        </form>

        {canSearch && data && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <p className="inline-flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-[#1D4ED8]" />
              Se encontraron{' '}
              <strong className="font-semibold text-slate-900">
                {formatNumber(data.pagination.total)} coincidencias
              </strong>{' '}
              en <strong className="font-semibold text-slate-900">{data.elapsedMs} ms</strong>
            </p>
            <span>Ordenado por: Mayor relevancia OCR</span>
          </div>
        )}
      </section>

      {/* Layout principal: Panel de Facetas (280px) + Resultados */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Panel izquierdo Refinar Resultados (280px) */}
        <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:w-[280px]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Refinar Resultados</h2>
            <button
              type="button"
              onClick={resetFacets}
              disabled={!hasFacetFilters}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] disabled:opacity-40"
            >
              Restablecer
            </button>
          </div>

          {/* Recuadro destacado Solo coincidencias en texto OCR */}
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/40 p-3 select-none">
            <input
              type="checkbox"
              checked={soloOcr}
              onChange={(e) => {
                setSoloOcr(e.target.checked);
                setPage(1);
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Solo coincidencias en texto OCR
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                Priorizar texto extraído dentro de documentos escaneados e indexados
              </p>
            </div>
          </label>

          {/* Faceta: Rango de Años */}
          <div className="mt-5">
            <h3 className="text-xs font-semibold text-slate-800">Rango de Años</h3>
            {data && data.facets.porAnio.length > 0 ? (
              <div className="mt-2.5 space-y-2">
                {data.facets.porAnio.map((facet) => {
                  const checked = selectedYears.includes(facet.anio);
                  return (
                    <label
                      key={facet.anio}
                      className="flex cursor-pointer items-center justify-between text-xs text-slate-700 hover:text-slate-900"
                    >
                      <span className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleYear(facet.anio)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                        />
                        {facet.anio}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {formatNumber(facet.total)}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-slate-400">
                {canSearch ? 'Sin facetas de año' : 'Ejecuta una búsqueda para ver facetas'}
              </p>
            )}
          </div>

          {/* Faceta: Departamentos */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold text-slate-800">Departamentos</h3>
            {data && data.facets.porDepartamento.length > 0 ? (
              <div className="mt-2.5 space-y-2">
                {data.facets.porDepartamento.map((dept) => {
                  const checked = selectedDepts.includes(dept.id);
                  return (
                    <label
                      key={dept.id}
                      className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700 hover:text-slate-900"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDept(dept.id)}
                          className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                        />
                        <span className="truncate" title={dept.nombre}>
                          {dept.nombre}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] font-medium text-slate-400">
                        {formatNumber(dept.total)}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-slate-400">
                {canSearch ? 'Sin facetas de área' : 'Ejecuta una búsqueda para ver facetas'}
              </p>
            )}
          </div>

          {/* Faceta: Tipo de Archivo */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold text-slate-800">Tipo de Archivo</h3>
            {data && data.facets.porExtension.length > 0 ? (
              <div className="mt-2.5 space-y-2">
                {data.facets.porExtension.map((extItem) => {
                  const normalized = extItem.extension.toLowerCase();
                  const checked = selectedExts.includes(normalized);
                  return (
                    <label
                      key={normalized}
                      className="flex cursor-pointer items-center justify-between text-xs text-slate-700 hover:text-slate-900"
                    >
                      <span className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleExt(normalized)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                        />
                        {formatExtensionLabel(normalized)}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {formatNumber(extItem.total)}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-slate-400">
                {canSearch ? 'Sin facetas de formato' : 'Ejecuta una búsqueda para ver facetas'}
              </p>
            )}
          </div>
        </aside>

        {/* Panel derecho: Tarjetas de Resultados */}
        <section className="min-w-0 flex-1 space-y-3.5">
          {!canSearch ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6 text-[#1D4ED8]" />}
              title="Explora el Acervo Documental con Búsqueda Full-Text"
              description="Escribe al menos 2 caracteres arriba para buscar en asuntos, códigos de expediente, títulos y texto completo extraído por OCR (PDF, Word, Excel e imágenes escaneadas)."
            />
          ) : isError ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-10 text-center">
              <AlertCircle className="h-8 w-8 text-rose-500" />
              <p className="mt-2 text-sm font-semibold text-rose-800">
                Error al ejecutar la búsqueda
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
                Buscando coincidencias en índices Full-Text y OCR...
              </p>
            </div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No se encontraron coincidencias"
              description={`No hay documentos visibles que coincidan con "${submittedQuery}" y los filtros activos.`}
              action={
                hasFacetFilters ? (
                  <button
                    type="button"
                    onClick={resetFacets}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Restablecer facetas
                  </button>
                ) : undefined
              }
            />
          ) : (
            <>
              {data.items.map((item) => {
                const matchPct = Math.min(100, Math.max(1, Math.round(item.porcentajeCoincidencia)));
                const barColor = matchPct >= 90 ? 'bg-emerald-600' : 'bg-[#1D4ED8]';
                const textColor = matchPct >= 90 ? 'text-emerald-700' : 'text-[#1D4ED8]';

                return (
                  <article
                    key={item.documentoId}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-slate-300 transition-colors"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      {/* Contenido principal izquierdo */}
                      <div className="min-w-0 flex-1 space-y-2.5">
                        {/* Línea superior: código, formato, meta, barra de coincidencia */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <Link
                              to={`/expedientes/${item.expedienteId}?doc=${item.documentoId}`}
                              className="font-bold text-[#1D4ED8] hover:underline"
                            >
                              {item.codigoExpediente}
                            </Link>
                            <FormatBadge extension={item.extension} size="xs" />
                            <span className="text-slate-400">&bull;</span>
                            <span className="text-slate-500">Año {item.anio}</span>
                            <span className="text-slate-400">&bull;</span>
                            <span className="text-slate-500">
                              {formatBytes(item.tamanoBytes)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${matchPct}%` }}
                              />
                            </div>
                            <span className={`text-xs font-semibold ${textColor}`}>
                              {matchPct}% coincidencia
                            </span>
                          </div>
                        </div>

                        {/* Título del documento */}
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 leading-snug">
                            {item.titulo}
                          </h3>
                          {item.asunto && item.asunto !== item.titulo && (
                            <p className="mt-0.5 text-xs text-slate-500 truncate">
                              Expediente: {item.asunto}
                            </p>
                          )}
                        </div>

                        {/* Chips de departamentos */}
                        {item.departamentos.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.departamentos.map((dept) => (
                              <Badge
                                key={dept.id}
                                variant={getDepartamentoVariant(dept.id)}
                                className="text-[11px] px-2 py-0.5"
                              >
                                {dept.nombre}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Recuadro gris claro con HighlightFragment seguro */}
                        {item.fragmento && (
                          <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                            <HighlightFragment text={item.fragmento} />
                          </div>
                        )}
                      </div>

                      {/* Botones de acción a la derecha */}
                      <div className="flex shrink-0 flex-row gap-2 sm:w-40 sm:flex-col">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-500" />
                          Previsualizar
                        </button>

                        <Link
                          to={`/expedientes/${item.expedienteId}?doc=${item.documentoId}`}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Abrir Expediente
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <Pagination
                  page={data.pagination.page}
                  totalPages={data.pagination.totalPages}
                  total={data.pagination.total}
                  limit={data.pagination.limit}
                  onPageChange={setPage}
                />
              </div>
            </>
          )}
        </section>
      </div>

      {/* Modal Visor Rápido */}
      <QuickPreviewModal
        open={previewItem !== null}
        onClose={() => setPreviewItem(null)}
        expedienteId={previewItem?.expedienteId}
        codigoExpediente={previewItem?.codigoExpediente}
        documento={
          previewItem
            ? {
                id: previewItem.documentoId,
                titulo: previewItem.titulo,
                nombreOriginal: previewItem.nombreOriginal,
                extension: previewItem.extension,
                mimeType: previewItem.mimeType,
                estadoIndexacion: previewItem.estadoIndexacion,
              }
            : null
        }
      />
    </div>
  );
}
