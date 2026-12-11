import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import type { DerivacionResponse } from '@/types/api.types';
import { derivacionesApi } from './api';

interface RejectDerivacionModalProps {
  open: boolean;
  onClose: () => void;
  derivacion: DerivacionResponse | null;
}

export function RejectDerivacionModal({
  open,
  onClose,
  derivacion,
}: RejectDerivacionModalProps) {
  const queryClient = useQueryClient();
  const [observacion, setObservacion] = useState('');

  useEffect(() => {
    if (open) setObservacion('');
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!derivacion) throw new Error('Derivación no seleccionada.');
      return derivacionesApi.rechazar(derivacion.id, { observacion: observacion.trim() });
    },
    onSuccess: (updated) => {
      toast.success(
        `Derivación de ${updated.expediente.codigoExpediente} rechazada correctamente`,
      );
      void queryClient.invalidateQueries({ queryKey: ['derivaciones'] });
      onClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (observacion.trim().length < 3) {
      toast.error('Debes indicar el motivo del rechazo (mínimo 3 caracteres).');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open && derivacion !== null}
      onClose={onClose}
      title="Rechazar Derivación"
      subtitle={
        derivacion
          ? `${derivacion.expediente.codigoExpediente} — De ${derivacion.departamentoOrigen.sigla} a ${derivacion.departamentoDestino.sigla}`
          : undefined
      }
      headerVariant="white"
      icon={<AlertTriangle className="h-4 w-4 text-rose-600" />}
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="reject-derivacion-form"
            disabled={observacion.trim().length < 3 || mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar Rechazo
          </button>
        </>
      }
    >
      <form id="reject-derivacion-form" onSubmit={handleSubmit} className="space-y-3">
        <p className="text-xs text-slate-600 leading-relaxed">
          Indica el motivo obligatorio por el cual se rechaza esta derivación. Quedará registrado
          en el historial y en la bitácora de auditoría.
        </p>

        <div>
          <label
            htmlFor="motivoRechazo"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Motivo del rechazo <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="motivoRechazo"
            rows={4}
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            placeholder="Ej. Falta adjuntar informe técnico de inspección previa o planos visados..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-100"
          />
        </div>
      </form>
    </Modal>
  );
}
