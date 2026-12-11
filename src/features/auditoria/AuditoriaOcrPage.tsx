import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Cpu,
  Hourglass,
  Loader2,
  RefreshCw,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/auth/AuthContext';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { formatNumber } from '@/utils/format';
import { auditoriaOcrApi } from './api';
import { AuditoriaTab } from './AuditoriaTab';
import { OcrQueueTab } from './OcrQueueTab';

type AuditMonitorTab = 'bitacora' | 'cola';

export function AuditoriaOcrPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const canAudit = hasPermission('auditoria.ver');
  const canOcrMonitor = canAudit || hasPermission('ocr.reprocesar');

  const [activeTab, setActiveTab] = useState<AuditMonitorTab>(canAudit ? 'bitacora' : 'cola');

  const resumenOcrQuery = useQuery({
    queryKey: ['ocr', 'resumen'],
    queryFn: () => auditoriaOcrApi.obtenerResumenOcr(),
    enabled: canOcrMonitor,
    refetchInterval: 10_000,
  });

  const auditTotalQuery = useQuery({
    queryKey: ['auditoria', 'total-kpi'],
    queryFn: () => auditoriaOcrApi.listarAuditoria({ page: 1, limit: 1 }),
    enabled: canAudit,
    refetchInterval: 10_000,
  });

  const reprocesarFallidosMutation = useMutation({
    mutationFn: () => auditoriaOcrApi.reprocesarFallidos(),
    onSuccess: (res) => {
      if (res.totalReencolados > 0) {
        toast.success(`Se reencolaron ${res.totalReencolados} documento(s) con error OCR.`);
      } else {
        toast.info('No existen documentos con error OCR pendientes de reprocesar.');
      }
      void queryClient.invalidateQueries({ queryKey: ['ocr'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (!canOcrMonitor) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          title="Acceso restringido"
          description="Este módulo requiere los permisos auditoria.ver u ocr.reprocesar."
        />
      </div>
    );
  }

  const resumen = resumenOcrQuery.data;
  const servicesHealthy = Boolean(resumen?.salud.redis.up && resumen?.salud.tika.up);
  const docsEnCola = (resumen?.colaBullmq.waiting ?? 0) + (resumen?.colaBullmq.active ?? 0);
  const erroresOcr = resumen?.documentosPorEstado.ERROR ?? 0;
  const avgSec = resumen ? (resumen.rendimiento.duracionPromedioMs / 1000).toFixed(1) : '0.0';

  return (
    <div className="mx-auto max-w-[1460px] space-y-5">
      {/* Cabecera */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Auditoría Institucional y Monitor del Motor OCR
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Bitácora inmutable de seguridad informática, control interno y salud del procesamiento
            documental local
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          Integridad SHA-256 Verificada
        </span>
      </div>

      {/* 2 Pestañas superiores */}
      <div className="flex border-b border-slate-200 gap-6">
        {canAudit && (
          <button
            type="button"
            onClick={() => setActiveTab('bitacora')}
            className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
              activeTab === 'bitacora'
                ? 'border-[#1D4ED8] text-[#1D4ED8]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Bitácora de Auditoría
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('cola')}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
            activeTab === 'cola'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Cola de Procesamiento OCR (BullMQ)
        </button>
      </div>

      {/* 4 Tarjetas KPI de estado del servidor local */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Eventos Auditados */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Eventos Auditados</span>
            <ScrollText className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {!canAudit
                ? '—'
                : auditTotalQuery.isLoading
                  ? '—'
                  : formatNumber(auditTotalQuery.data?.meta.total ?? 0)}
            </span>
            <span className="text-xs font-medium text-slate-500">Registro inmutable</span>
          </div>
        </div>

        {/* Card 2: Estado Servicios OCR */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Estado Servicios OCR</span>
            <Cpu className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                {resumenOcrQuery.isLoading
                  ? '—'
                  : resumen?.colaBullmq.workerActive
                    ? 'Worker Activo'
                    : 'Worker Inactivo'}
              </span>
              {resumen && (
                <p className="text-[11px] text-slate-500">
                  Redis {resumen.salud.redis.up ? `${resumen.salud.redis.latencyMs}ms` : 'OFF'} ·
                  Tika {resumen.salud.tika.up ? `${resumen.salud.tika.latencyMs}ms` : 'OFF'}
                </p>
              )}
            </div>
            {!resumenOcrQuery.isLoading && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  servicesHealthy
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {servicesHealthy ? 'Saludable' : 'Degradado'}
              </span>
            )}
          </div>
        </div>

        {/* Card 3: Documentos en Cola */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Documentos en Cola</span>
            <Hourglass className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {resumenOcrQuery.isLoading ? '—' : formatNumber(docsEnCola)}
            </span>
            <span className="text-xs font-medium text-slate-500">
              BullMQ · ~{avgSec} s prom.
            </span>
          </div>
        </div>

        {/* Card 4: Errores OCR Pendientes */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Errores OCR Pendientes</span>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {resumenOcrQuery.isLoading ? '—' : formatNumber(erroresOcr)}
            </span>

            <PermissionGate permission="ocr.reprocesar">
              <button
                type="button"
                disabled={reprocesarFallidosMutation.isPending || erroresOcr === 0}
                onClick={() => reprocesarFallidosMutation.mutate()}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
              >
                {reprocesarFallidosMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Reprocesar
              </button>
            </PermissionGate>
          </div>
        </div>
      </section>

      {activeTab === 'bitacora' && canAudit ? <AuditoriaTab /> : <OcrQueueTab />}
    </div>
  );
}
