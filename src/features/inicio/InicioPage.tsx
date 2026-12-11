import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeftRight,
  ArrowRight,
  Eye,
  FolderKanban,
  FolderOpen,
  FolderUp,
  Hourglass,
  Loader2,
  ScanText,
  Search,
} from 'lucide-react';
import {
  Badge,
  EstadoExpedienteBadge,
  getDepartamentoVariant,
  RolBadge,
} from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormatBadge } from '@/components/ui/FormatBadge';
import { useAuth } from '@/features/auth/AuthContext';
import { derivacionesApi } from '@/features/derivaciones/api';
import { useExpedientesKpi, useExpedientesList } from '@/features/expedientes/hooks';
import { formatDate, formatNumber } from '@/utils/format';

export function InicioPage() {
  const { user, hasPermission } = useAuth();
  const canViewExpedientes = hasPermission('expedientes.ver');
  const canViewLotes = hasPermission('lotes.ver');
  const canViewDerivaciones = hasPermission('derivaciones.ver');

  const { data: kpi, isLoading: kpiLoading } = useExpedientesKpi(canViewExpedientes);
  const { data: recientesPage, isLoading: recientesLoading } = useExpedientesList({
    page: 1,
    limit: 5,
  });

  const derivacionesPendientesQuery = useQuery({
    queryKey: ['derivaciones', 'inicio-pendientes'],
    queryFn: () =>
      derivacionesApi.listar({ bandeja: 'recibidos', estado: 'ENVIADO', page: 1, limit: 1 }),
    enabled: canViewDerivaciones,
    staleTime: 30_000,
  });

  const porcentajeLegibles = useMemo(() => {
    if (!kpi || kpi.totalDocumentos === 0) return '0.0';
    return ((kpi.documentosIndexados / kpi.totalDocumentos) * 100).toFixed(1);
  }, [kpi]);

  const porcentajeLotes = Math.min(100, Math.max(0, Math.round(kpi?.porcentajeAvanceLotes ?? 0)));
  const pendientesDerivacion = derivacionesPendientesQuery.data?.meta.total ?? 0;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Saludo institucional ejecutivo */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              Municipalidad Distrital de Marcona · Archivo Digital Institucional
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Bienvenido, {user?.nombres} {user?.apellidos}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Resumen operativo del repositorio documental y accesos directos a tus módulos
              habilitados.
            </p>
          </div>

          {user && (
            <div className="flex flex-col items-start gap-2 lg:items-end">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Rol activo:</span>
                <RolBadge codigo={user.rol.codigo} nombre={user.rol.nombre} />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                {user.departamentos.length > 0 ? (
                  user.departamentos.map((dept) => (
                    <Badge key={dept.id} variant={getDepartamentoVariant(dept.id)}>
                      {dept.sigla} — {dept.nombre}
                    </Badge>
                  ))
                ) : (
                  <Badge variant="slate">Alcance institucional global</Badge>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4 Tarjetas KPI reales */}
      {canViewExpedientes && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Lotes de Digitalización</span>
              <Archive className="h-4 w-4 text-[#1D4ED8]" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight text-slate-900">
                {kpiLoading ? '—' : `${porcentajeLotes}%`}
              </span>
              <span className="text-xs font-medium text-slate-500">avance registrado</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#1D4ED8] transition-all duration-500"
                style={{ width: `${porcentajeLotes}%` }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Accesos rápidos RBAC */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Accesos Rápidos</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            to="/busqueda"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-[#1D4ED8] hover:shadow-sm transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8]">
                <Search className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 group-hover:translate-x-0.5 group-hover:text-[#1D4ED8] transition-all" />
            </div>
            <div className="mt-4">
              <h3 className="text-sm font-bold text-slate-900">Búsqueda Inteligente</h3>
              <p className="mt-1 text-xs text-slate-500">
                Consulta instantánea Full-Text y texto extraído por OCR con facetas.
              </p>
            </div>
          </Link>

          {canViewExpedientes && (
            <Link
              to="/expedientes"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-[#1D4ED8] hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                  <FolderKanban className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-300 group-hover:translate-x-0.5 group-hover:text-[#1D4ED8] transition-all" />
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-900">Bandeja de Expedientes</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Administra expedientes, filtra por gerencia/subgerencia y visualiza archivos.
                </p>
              </div>
            </Link>
          )}

          {canViewLotes && (
            <Link
              to="/lotes"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-[#1D4ED8] hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <FolderUp className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-300 group-hover:translate-x-0.5 group-hover:text-[#1D4ED8] transition-all" />
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-900">Carga Masiva / Lotes</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Controla lotes físicos y sube múltiples documentos con indexación OCR en vivo.
                </p>
              </div>
            </Link>
          )}

          {canViewDerivaciones && (
            <Link
              to="/derivaciones"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-[#1D4ED8] hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <ArrowLeftRight className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2">
                  {pendientesDerivacion > 0 && (
                    <Badge variant="amber">{pendientesDerivacion} pendientes</Badge>
                  )}
                  <ArrowRight className="h-4 w-4 text-slate-300 group-hover:translate-x-0.5 group-hover:text-[#1D4ED8] transition-all" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-900">Derivaciones Pendientes</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Recepciona, rechaza o deriva expedientes entre gerencias y subgerencias.
                </p>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Últimos 5 expedientes recientes */}
      {canViewExpedientes && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Expedientes Recientes</h2>
              <p className="text-xs text-slate-500">
                Últimos 5 registros visibles en tu ámbito organizacional
              </p>
            </div>
            <Link
              to="/expedientes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Ver bandeja completa
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recientesLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
            </div>
          ) : !recientesPage || recientesPage.items.length === 0 ? (
            <EmptyState
              className="border-0 py-10"
              title="Aún no hay expedientes recientes"
              description="Cuando se registren expedientes en tus áreas asignadas aparecerán aquí."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recientesPage.items.map((exp) => (
                <div
                  key={exp.id}
                  className="flex flex-col gap-3 px-5 py-3.5 hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/expedientes/${exp.id}`}
                        className="text-xs font-bold text-[#1D4ED8] hover:underline"
                      >
                        {exp.codigoExpediente}
                      </Link>
                      <EstadoExpedienteBadge estado={exp.estado} />
                      <span className="text-[11px] text-slate-400">
                        Año {exp.anio} · {formatDate(exp.creadoEn)}
                      </span>
                    </div>
                    <p className="truncate text-xs font-semibold text-slate-900">{exp.asunto}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {exp.departamentos.slice(0, 3).map((d) => (
                        <Badge
                          key={d.id}
                          variant={getDepartamentoVariant(d.id)}
                          className="text-[10px] px-2 py-0.5"
                        >
                          {d.sigla} — {d.nombre}
                        </Badge>
                      ))}
                      {exp.extensiones.map((ext) => (
                        <FormatBadge key={ext} extension={ext} size="xs" />
                      ))}
                    </div>
                  </div>

                  <Link
                    to={`/expedientes/${exp.id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:bg-blue-50/60 hover:text-[#1D4ED8] transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Abrir
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
