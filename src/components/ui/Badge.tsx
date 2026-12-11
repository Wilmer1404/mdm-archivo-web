import type { ReactNode } from 'react';
import type {
  EstadoColaIndexacion,
  EstadoDerivacion,
  EstadoExpediente,
  EstadoLote,
  NivelConfidencialidad,
  PrioridadExpediente,
  TipoVinculoDepartamento,
} from '@/types/api.types';

export type BadgeVariant =
  | 'slate'
  | 'blue'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'purple'
  | 'cyan';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
  cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200',
};

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

export function Badge({ variant = 'slate', className = '', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

const ESTADO_EXPEDIENTE_META: Record<
  EstadoExpediente,
  { label: string; variant: BadgeVariant }
> = {
  REGISTRADO: { label: 'Registrado', variant: 'slate' },
  EN_TRAMITE: { label: 'En Trámite', variant: 'indigo' },
  OBSERVADO: { label: 'Observado', variant: 'amber' },
  APROBADO: { label: 'Aprobado', variant: 'emerald' },
  ARCHIVADO: { label: 'Archivado', variant: 'slate' },
  ANULADO: { label: 'Anulado', variant: 'rose' },
};

export function EstadoExpedienteBadge({ estado }: { estado: EstadoExpediente }) {
  const meta = ESTADO_EXPEDIENTE_META[estado];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const PRIORIDAD_META: Record<PrioridadExpediente, { label: string; variant: BadgeVariant }> = {
  BAJA: { label: 'Baja', variant: 'slate' },
  NORMAL: { label: 'Normal', variant: 'blue' },
  ALTA: { label: 'Alta', variant: 'amber' },
  URGENTE: { label: 'Urgente', variant: 'rose' },
};

export function PrioridadBadge({ prioridad }: { prioridad: PrioridadExpediente }) {
  const meta = PRIORIDAD_META[prioridad];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const CONFIDENCIALIDAD_META: Record<
  NivelConfidencialidad,
  { label: string; variant: BadgeVariant }
> = {
  PUBLICO: { label: 'Público', variant: 'emerald' },
  INTERNO: { label: 'Interno', variant: 'slate' },
  RESERVADO: { label: 'Reservado', variant: 'amber' },
  CONFIDENCIAL: { label: 'Confidencial', variant: 'rose' },
};

export function ConfidencialidadBadge({ nivel }: { nivel: NivelConfidencialidad }) {
  const meta = CONFIDENCIALIDAD_META[nivel];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const ESTADO_DERIVACION_META: Record<
  EstadoDerivacion,
  { label: string; variant: BadgeVariant }
> = {
  ENVIADO: { label: 'Enviado', variant: 'amber' },
  RECIBIDO: { label: 'Recibido', variant: 'emerald' },
  RECHAZADO: { label: 'Rechazado', variant: 'rose' },
};

export function EstadoDerivacionBadge({ estado }: { estado: EstadoDerivacion }) {
  const meta = ESTADO_DERIVACION_META[estado];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const VINCULO_LABELS: Record<TipoVinculoDepartamento, string> = {
  PROPIETARIO: 'Propietario',
  ASIGNADO: 'Asignado',
  COPIA: 'Copia',
  CONSULTA: 'Consulta',
};

const DEPT_COLORS: readonly BadgeVariant[] = [
  'blue',
  'purple',
  'cyan',
  'amber',
  'indigo',
  'emerald',
];

export function getDepartamentoVariant(id: number): BadgeVariant {
  const index = Math.abs(id) % DEPT_COLORS.length;
  return DEPT_COLORS[index] ?? 'blue';
}

export function getVinculoLabel(tipoVinculo: TipoVinculoDepartamento): string {
  return VINCULO_LABELS[tipoVinculo];
}

const ESTADO_LOTE_META: Record<EstadoLote, { label: string; variant: BadgeVariant }> = {
  ABIERTO: { label: 'Abierto', variant: 'amber' },
  EN_PROCESO: { label: 'En Proceso', variant: 'blue' },
  CERRADO: { label: 'Cerrado', variant: 'slate' },
  VERIFICADO: { label: 'Verificado', variant: 'emerald' },
};

export function EstadoLoteBadge({ estado }: { estado: EstadoLote }) {
  const meta = ESTADO_LOTE_META[estado];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const ESTADO_COLA_OCR_META: Record<
  EstadoColaIndexacion,
  { label: string; variant: BadgeVariant }
> = {
  EN_COLA: { label: 'En cola', variant: 'slate' },
  PROCESANDO: { label: 'Procesando', variant: 'blue' },
  COMPLETADO: { label: 'Completado', variant: 'emerald' },
  FALLIDO: { label: 'Fallido', variant: 'rose' },
  REINTENTANDO: { label: 'Reintentando', variant: 'amber' },
};

export function EstadoColaOcrBadge({ estado }: { estado: EstadoColaIndexacion }) {
  const meta = ESTADO_COLA_OCR_META[estado];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const ROL_STYLE: Record<string, string> = {
  ADMIN: 'bg-[#0F294A] text-white border-[#0F294A]',
  JEFE_AREA: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  ARCHIVO_CENTRAL: 'bg-purple-50 text-purple-700 border-purple-200',
  OPERADOR: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONSULTOR: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function RolBadge({ codigo, nombre }: { codigo: string; nombre?: string }) {
  const classes = ROL_STYLE[codigo] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      title={nombre ?? codigo}
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${classes}`}
    >
      {codigo}
    </span>
  );
}
