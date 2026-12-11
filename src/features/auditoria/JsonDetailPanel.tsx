import { useState } from 'react';
import { Check, Code2, Copy, Lock } from 'lucide-react';
import { toast } from 'sonner';
import type { AuditoriaEventoResponse } from '@/types/api.types';

interface JsonDetailPanelProps {
  evento: AuditoriaEventoResponse | null;
}

export function JsonDetailPanel({ evento }: JsonDetailPanelProps) {
  const [copied, setCopied] = useState(false);

  const formattedJson = evento ? JSON.stringify(evento, null, 2) : '';

  async function handleCopy() {
    if (!formattedJson) return;
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      toast.success('JSON del evento copiado al portapapeles');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('No se pudo copiar el contenido JSON.');
    }
  }

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Code2 className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
          <h3 className="text-xs font-bold text-slate-900">Detalle JSON</h3>
          {evento && (
            <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
              EVT-{evento.id}
            </span>
          )}
        </div>

        {evento && (
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Copiar
              </>
            )}
          </button>
        )}
      </div>

      <div className="flex-1 p-3">
        {evento ? (
          <pre className="h-[460px] overflow-auto rounded-lg bg-[#0F294A] p-4 font-mono text-[11px] leading-relaxed text-slate-100">
            {formattedJson}
          </pre>
        ) : (
          <div className="flex h-[460px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <Code2 className="h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-700">
              Selecciona un evento de la bitácora
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Haz clic en &ldquo;Ver JSON&rdquo; en cualquier fila para inspeccionar su carga
              completa inmutable.
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[11px] text-slate-500">
        <span>Registro inmutable de auditoría</span>
        <Lock className="h-3.5 w-3.5 text-emerald-600" />
      </div>
    </aside>
  );
}
