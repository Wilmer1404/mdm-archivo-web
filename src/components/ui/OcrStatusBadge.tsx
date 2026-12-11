import { AlertCircle, CheckCircle2, Clock, Loader2, MinusCircle } from 'lucide-react';
import type { EstadoIndexacion, ResumenOcrExpediente } from '@/types/api.types';

interface OcrStatusBadgeProps {
  estado: EstadoIndexacion;
  compact?: boolean;
}

const OCR_CONFIG: Record<
  EstadoIndexacion,
  {
    label: string;
    classes: string;
    icon: 'check' | 'spin' | 'clock' | 'error' | 'none';
  }
> = {
  INDEXADO: {
    label: 'Indexado',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: 'check',
  },
  PROCESANDO: {
    label: 'Procesando',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: 'spin',
  },
  PENDIENTE: {
    label: 'Pendiente',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: 'clock',
  },
  ERROR: {
    label: 'Error OCR',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: 'error',
  },
  NO_APLICA: {
    label: 'No aplica',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: 'none',
  },
};

export function OcrStatusBadge({ estado, compact = false }: OcrStatusBadgeProps) {
  const cfg = OCR_CONFIG[estado];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap ${cfg.classes} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      {cfg.icon === 'check' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
      {cfg.icon === 'spin' && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />}
      {cfg.icon === 'clock' && <Clock className="h-3.5 w-3.5 shrink-0" />}
      {cfg.icon === 'error' && <AlertCircle className="h-3.5 w-3.5 shrink-0" />}
      {cfg.icon === 'none' && <MinusCircle className="h-3.5 w-3.5 shrink-0" />}
      {cfg.label}
    </span>
  );
}

export function resolveExpedienteOcrState(
  resumen: ResumenOcrExpediente,
  totalDocumentos: number,
): EstadoIndexacion {
  if (totalDocumentos === 0) return 'NO_APLICA';
  if (resumen.procesando > 0) return 'PROCESANDO';
  if (resumen.pendientes > 0) return 'PENDIENTE';
  if (resumen.errores > 0) return 'ERROR';
  if (resumen.indexados > 0) return 'INDEXADO';
  return 'NO_APLICA';
}
