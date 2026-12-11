import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Download,
  FilterX,
  Loader2,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { adminApi } from '@/features/admin/api';
import { useAuth } from '@/features/auth/AuthContext';
import { useDepartamentos } from '@/features/expedientes/hooks';
import type { AuditoriaEventoResponse } from '@/types/api.types';
import { formatDateTime } from '@/utils/format';
import { auditoriaOcrApi } from './api';
import { JsonDetailPanel } from './JsonDetailPanel';

const ACCION_OPTIONS = [
  'LOGIN',
  'LOGOUT',
  'REFRESH_TOKEN',
  'CREAR_EXPEDIENTE',
  'ACTUALIZAR_EXPEDIENTE',
  'ELIMINAR_EXPEDIENTE',
  'SUBIR_DOCUMENTO',
  'SUBIR_VERSION_DOCUMENTO',
  'PREVISUALIZAR_DOCUMENTO',
  'DESCARGAR_DOCUMENTO',
  'ELIMINAR_DOCUMENTO',
  'DERIVAR_EXPEDIENTE',
  'RECIBIR_DERIVACION',
  'RECHAZAR_DERIVACION',
  'BUSQUEDA',
  'REPROCESAR_OCR',
  'CREAR_LOTE',
  'ACTUALIZAR_LOTE',
  'CREAR_USUARIO',
  'ACTUALIZAR_USUARIO',
  'REVOCAR_SESIONES',
];

function getActionVariant(accion: string): BadgeVariant {
  const upper = accion.toUpperCase();
  if (upper.includes('CREAR') || upper.includes('SUBIR') || upper.includes('RECIBIR')) {
    return 'emerald';
  }
  if (upper.includes('DERIVAR') || upper.includes('ACTUALIZAR')) {
    return 'purple';
  }
  if (upper.includes('DESCARGAR') || upper.includes('REPROCESAR')) {
    return 'amber';
  }
  if (upper.includes('ELIMINAR') || upper.includes('RECHAZAR') || upper.includes('REVOCAR')) {
    return 'rose';
  }
  if (upper.includes('BUSQUEDA') || upper.includes('PREVISUALIZAR')) {
    return 'cyan';
  }
  return 'slate';
}

function isMobileUserAgent(ua: string | null): boolean {
  if (!ua) return false;
  return /android|iphone|ipad|mobile|okhttp|expo|dart/i.test(ua);
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ');
  if (/[",;]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function exportAuditoriaCsv(items: AuditoriaEventoResponse[]) {
  const headers = [
    'ID',
    'FechaHora',
    'Usuario',
    'DNI',
    'Departamento',
    'Accion',
    'EntidadTipo',
    'EntidadId',
    'IpOrigen',
    'DetalleJson',
  ];

  const rows = items.map((ev) => [
    ev.id,
    ev.creadoEn,
    ev.usuario ? `${ev.usuario.nombres} ${ev.usuario.apellidos}` : 'Sistema',
    ev.usuario?.dni ?? '',
    ev.departamento ? `${ev.departamento.sigla} - ${ev.departamento.nombre}` : '',
    ev.accion,
    ev.entidadTipo,
    ev.entidadId ?? '',
    ev.ipOrigen ?? '',
    ev.detalleJson ? JSON.stringify(ev.detalleJson) : '',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  link.href = url;
  link.download = `auditoria-mdm-marcona-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function AuditoriaTab() {
  const { hasPermission } = useAuth();
  const { data: departamentos = [] } = useDepartamentos();

  const [page, setPage] = useState(1);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [usuarioId, setUsuarioId] = useState('');
  const [departamentoId, setDepartamentoId] = useState<number | ''>('');
  const [accion, setAccion] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<AuditoriaEventoResponse | null>(null);

  const usuariosQuery = useQuery({
    queryKey: ['admin', 'usuarios', 'filter-auditoria'],
    queryFn: () => adminApi.listarUsuarios({ page: 1, limit: 100 }),
    enabled: hasPermission('usuarios.ver'),
    staleTime: 60_000,
  });

  const queryParams = useMemo(
    () => ({
      page,
      limit: 15,
      ...(usuarioId ? { usuarioId } : {}),
      ...(departamentoId !== '' ? { departamentoId } : {}),
      ...(accion ? { accion } : {}),
      ...(fechaDesde ? { fechaDesde: `${fechaDesde}T00:00:00.000Z` } : {}),
      ...(fechaHasta ? { fechaHasta: `${fechaHasta}T23:59:59.999Z` } : {}),
    }),
    [page, usuarioId, departamentoId, accion, fechaDesde, fechaHasta],
  );

  const auditoriaQuery = useQuery({
    queryKey: ['auditoria', 'list', queryParams],
    queryFn: () => auditoriaOcrApi.listarAuditoria(queryParams),
    enabled: hasPermission('auditoria.ver'),
    placeholderData: (prev) => prev,
  });

  // Seleccionar automáticamente el primer evento visible al cambiar resultados
  useEffect(() => {
    const items = auditoriaQuery.data?.items ?? [];
    if (items.length === 0) {
      setSelectedEvent(null);
      return;
    }
    setSelectedEvent((current) => {
      if (current && items.some((item) => item.id === current.id)) {
        return current;
      }
      return items[0] ?? null;
    });
  }, [auditoriaQuery.data]);

  const hasFilters =
    fechaDesde !== '' ||
    fechaHasta !== '' ||
    usuarioId !== '' ||
    departamentoId !== '' ||
    accion !== '';

  function clearFilters() {
    setFechaDesde('');
    setFechaHasta('');
    setUsuarioId('');
    setDepartamentoId('');
    setAccion('');
    setPage(1);
  }

  function handleExportCsv() {
    const items = auditoriaQuery.data?.items ?? [];
    if (items.length === 0) {
      toast.info('No hay eventos filtrados para exportar.');
      return;
    }
    exportAuditoriaCsv(items);
    toast.success(`Reporte CSV generado (${items.length} eventos)`);
  }

  if (!hasPermission('auditoria.ver')) {
    return (
      <EmptyState
        title="Acceso restringido"
        description="No cuentas con el permiso auditoria.ver para consultar la bitácora institucional."
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra de filtros + Exportar CSV */}
      <section className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Fecha Desde
            </label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Fecha Hasta
            </label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            />
          </div>

          {hasPermission('usuarios.ver') && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Usuario
              </label>
              <select
                value={usuarioId}
                onChange={(e) => {
                  setUsuarioId(e.target.value);
                  setPage(1);
                }}
                className="max-w-[190px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="">Todos los usuarios</option>
                {(usuariosQuery.data?.items ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombres} {u.apellidos} ({u.dni})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Departamento
            </label>
            <select
              value={departamentoId}
              onChange={(e) => {
                setDepartamentoId(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="max-w-[190px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">Todos los departamentos</option>
              {departamentos.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.sigla} — {d.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Tipo de Acción
            </label>
            <select
              value={accion}
              onChange={(e) => {
                setAccion(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">Todas las acciones</option>
              {ACCION_OPTIONS.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <FilterX className="h-3.5 w-3.5" />
              Limpiar
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Download className="h-3.5 w-3.5 text-[#1D4ED8]" />
          Exportar Reporte CSV
        </button>
      </section>

      {/* Layout maestro-detalle */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1">
          {auditoriaQuery.isError ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-10 text-center">
              <AlertCircle className="h-7 w-7 text-rose-500" />
              <p className="mt-2 text-xs text-rose-700">
                {getErrorMessage(auditoriaQuery.error)}
              </p>
            </div>
          ) : auditoriaQuery.isLoading ? (
            <div className="flex justify-center rounded-xl border border-slate-200 bg-white py-16">
              <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
            </div>
          ) : !auditoriaQuery.data || auditoriaQuery.data.items.length === 0 ? (
            <EmptyState
              title="Sin eventos de auditoría"
              description="No se encontraron eventos para los filtros seleccionados."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
              <div className="w-full overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50/80">
                    <tr>
                      <th className="whitespace-nowrap px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Fecha y Hora
                      </th>
                      <th className="whitespace-nowrap px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Usuario y Área
                      </th>
                      <th className="whitespace-nowrap px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Acción
                      </th>
                      <th className="whitespace-nowrap px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Entidad Afectada
                      </th>
                      <th className="whitespace-nowrap px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        IP / Disp.
                      </th>
                      <th className="whitespace-nowrap px-3.5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Detalle
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {auditoriaQuery.data.items.map((ev) => {
                      const selected = selectedEvent?.id === ev.id;
                      const mobile = isMobileUserAgent(ev.userAgent);
                      return (
                        <tr
                          key={ev.id}
                          onClick={() => setSelectedEvent(ev)}
                          className={`cursor-pointer transition-colors ${
                            selected ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="whitespace-nowrap px-3.5 py-3 text-slate-700 font-medium">
                            {formatDateTime(ev.creadoEn)}
                          </td>

                          <td className="px-3.5 py-3">
                            <p className="font-semibold text-slate-900">
                              {ev.usuario
                                ? `${ev.usuario.nombres} ${ev.usuario.apellidos}`
                                : 'Sistema'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {ev.departamento ? ev.departamento.nombre : 'Sin área'}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-3.5 py-3">
                            <Badge variant={getActionVariant(ev.accion)} className="text-[10px]">
                              {ev.accion}
                            </Badge>
                          </td>

                          <td className="max-w-[170px] px-3.5 py-3">
                            <p className="font-semibold text-slate-800">{ev.entidadTipo}</p>
                            {ev.entidadId && (
                              <p
                                className="truncate font-mono text-[10px] text-slate-500"
                                title={ev.entidadId}
                              >
                                {ev.entidadId}
                              </p>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-3.5 py-3">
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                              {mobile ? (
                                <span title={ev.userAgent ?? 'Dispositivo móvil'}>
                                  <Smartphone className="h-3.5 w-3.5 text-[#1D4ED8]" />
                                </span>
                              ) : (
                                <span title={ev.userAgent ?? 'Navegador Web'}>
                                  <Monitor className="h-3.5 w-3.5 text-slate-400" />
                                </span>
                              )}
                              <span className="font-mono">{ev.ipOrigen || '—'}</span>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-3.5 py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEvent(ev);
                              }}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                selected
                                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              Ver JSON
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={auditoriaQuery.data.meta.page}
                totalPages={auditoriaQuery.data.meta.totalPages}
                total={auditoriaQuery.data.meta.total}
                limit={auditoriaQuery.data.meta.limit}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>

        {/* Panel lateral Detalle JSON */}
        <div className="w-full shrink-0 min-w-0 xl:w-[340px]">
          <JsonDetailPanel evento={selectedEvent} />
        </div>
      </div>
    </div>
  );
}
