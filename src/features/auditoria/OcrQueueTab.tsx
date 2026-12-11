import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Loader2, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { EstadoColaOcrBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormatBadge } from '@/components/ui/FormatBadge';
import { Pagination } from '@/components/ui/Pagination';
import { PermissionGate } from '@/features/auth/PermissionGate';
import type { EstadoColaIndexacion } from '@/types/api.types';
import { formatDateTime } from '@/utils/format';
import { auditoriaOcrApi } from './api';

export function OcrQueueTab() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [estado, setEstado] = useState<'' | EstadoColaIndexacion>('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const queryParams = useMemo(
    () => ({
      page,
      limit: 15,
      ...(estado ? { estado } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    }),
    [page, estado, debouncedSearch],
  );

  const colaQuery = useQuery({
    queryKey: ['ocr', 'cola', queryParams],
    queryFn: () => auditoriaOcrApi.listarColaOcr(queryParams),
    refetchInterval: 5000,
    placeholderData: (prev) => prev,
  });

  const reprocesarMutation = useMutation({
    mutationFn: (documentoId: string) => auditoriaOcrApi.reprocesarDocumento(documentoId),
    onSuccess: () => {
      toast.success('Trabajo OCR reencolado correctamente');
      void queryClient.invalidateQueries({ queryKey: ['ocr'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar documento, expediente o error..."
              className="w-64 rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span>Estado</span>
            <select
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value as '' | EstadoColaIndexacion);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="">Todos</option>
              <option value="EN_COLA">En cola</option>
              <option value="PROCESANDO">Procesando</option>
              <option value="COMPLETADO">Completado</option>
              <option value="FALLIDO">Fallido</option>
              <option value="REINTENTANDO">Reintentando</option>
            </select>
          </label>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Monitoreo en vivo (cada 5 s)
        </span>
      </section>

      {/* Tabla paginada de trabajos BullMQ */}
      {colaQuery.isError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-10 text-center">
          <AlertCircle className="h-7 w-7 text-rose-500" />
          <p className="mt-2 text-xs text-rose-700">{getErrorMessage(colaQuery.error)}</p>
        </div>
      ) : colaQuery.isLoading ? (
        <div className="flex justify-center rounded-xl border border-slate-200 bg-white py-14">
          <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
        </div>
      ) : !colaQuery.data || colaQuery.data.items.length === 0 ? (
        <EmptyState
          title="Sin trabajos en la cola OCR"
          description="No se encontraron registros de indexación para los filtros actuales."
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
                    Documento
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Estado Cola
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Intentos
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Duración
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Detalle / Error
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {colaQuery.data.items.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link
                        to={`/expedientes/${job.documento.expediente.id}?doc=${job.documento.id}`}
                        className="font-bold text-[#1D4ED8] hover:underline"
                      >
                        {job.documento.expediente.codigoExpediente}
                      </Link>
                      <p className="text-[11px] text-slate-400">
                        Año {job.documento.expediente.anio}
                      </p>
                    </td>

                    <td className="max-w-xs px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FormatBadge extension={job.documento.extension} size="xs" />
                        <span className="truncate font-semibold text-slate-800">
                          {job.documento.titulo}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        v{job.documento.versionActual} · {formatDateTime(job.actualizadoEn)}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <EstadoColaOcrBadge estado={job.estado} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                      {job.intentos} / {job.maxIntentos}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {job.duracionMs !== null
                        ? job.duracionMs >= 1000
                          ? `${(job.duracionMs / 1000).toFixed(2)} s`
                          : `${job.duracionMs} ms`
                        : '—'}
                    </td>

                    <td className="max-w-xs px-4 py-3">
                      {job.mensajeError ? (
                        <p className="line-clamp-2 text-[11px] text-rose-600" title={job.mensajeError}>
                          {job.mensajeError}
                        </p>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {job.jobIdBullmq ? `Job #${job.jobIdBullmq}` : 'Procesado sin incidencias'}
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <PermissionGate permission="ocr.reprocesar">
                        <button
                          type="button"
                          disabled={reprocesarMutation.isPending}
                          onClick={() => reprocesarMutation.mutate(job.documento.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8] disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reprocesar
                        </button>
                      </PermissionGate>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={colaQuery.data.meta.page}
            totalPages={colaQuery.data.meta.totalPages}
            total={colaQuery.data.meta.total}
            limit={colaQuery.data.meta.limit}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
