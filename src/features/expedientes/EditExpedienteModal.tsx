import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import type {
  EstadoExpediente,
  ExpedienteDetail,
  NivelConfidencialidad,
  PrioridadExpediente,
} from '@/types/api.types';
import { useUpdateExpedienteMutation } from './hooks';

const editExpedienteSchema = z.object({
  asunto: z.string().trim().min(3, 'Mínimo 3 caracteres').max(500),
  descripcion: z.string().trim().max(5000),
  estado: z.enum(['REGISTRADO', 'EN_TRAMITE', 'OBSERVADO', 'APROBADO', 'ARCHIVADO', 'ANULADO']),
  prioridad: z.enum(['BAJA', 'NORMAL', 'ALTA', 'URGENTE']),
  nivelConfidencialidad: z.enum(['PUBLICO', 'INTERNO', 'RESERVADO', 'CONFIDENCIAL']),
  fechaDocumentoOrigen: z.string(),
});

type EditExpedienteForm = z.infer<typeof editExpedienteSchema>;

interface EditExpedienteModalProps {
  open: boolean;
  onClose: () => void;
  expediente: ExpedienteDetail;
}

export function EditExpedienteModal({ open, onClose, expediente }: EditExpedienteModalProps) {
  const updateMutation = useUpdateExpedienteMutation(expediente.id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditExpedienteForm>({
    resolver: zodResolver(editExpedienteSchema),
  });

  useEffect(() => {
    if (!open) return;
    reset({
      asunto: expediente.asunto,
      descripcion: expediente.descripcion ?? '',
      estado: expediente.estado,
      prioridad: expediente.prioridad,
      nivelConfidencialidad: expediente.nivelConfidencialidad,
      fechaDocumentoOrigen: expediente.fechaDocumentoOrigen ?? '',
    });
  }, [open, expediente, reset]);

  async function onSubmit(values: EditExpedienteForm) {
    try {
      await updateMutation.mutateAsync({
        asunto: values.asunto,
        descripcion: values.descripcion.trim().length > 0 ? values.descripcion.trim() : null,
        estado: values.estado as EstadoExpediente,
        prioridad: values.prioridad as PrioridadExpediente,
        nivelConfidencialidad: values.nivelConfidencialidad as NivelConfidencialidad,
        fechaDocumentoOrigen: values.fechaDocumentoOrigen || null,
      });
      toast.success('Expediente actualizado correctamente');
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar Expediente"
      subtitle={expediente.codigoExpediente}
      headerVariant="white"
      icon={<Pencil className="h-4 w-4 text-[#1D4ED8]" />}
      maxWidthClass="max-w-xl"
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
            form="edit-expediente-form"
            disabled={updateMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Guardar Cambios
          </button>
        </>
      }
    >
      <form
        id="edit-expediente-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Asunto *</label>
          <input
            type="text"
            {...register('asunto')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          {errors.asunto && (
            <p className="mt-1 text-xs text-rose-600">{errors.asunto.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Descripción / Observaciones
          </label>
          <textarea
            rows={3}
            {...register('descripcion')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Estado</label>
            <select
              {...register('estado')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="REGISTRADO">Registrado</option>
              <option value="EN_TRAMITE">En Trámite</option>
              <option value="OBSERVADO">Observado</option>
              <option value="APROBADO">Aprobado</option>
              <option value="ARCHIVADO">Archivado</option>
              <option value="ANULADO">Anulado</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Prioridad</label>
            <select
              {...register('prioridad')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="BAJA">Baja</option>
              <option value="NORMAL">Normal</option>
              <option value="ALTA">Alta</option>
              <option value="URGENTE">Urgente</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Confidencialidad
            </label>
            <select
              {...register('nivelConfidencialidad')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="PUBLICO">Público</option>
              <option value="INTERNO">Interno</option>
              <option value="RESERVADO">Reservado</option>
              <option value="CONFIDENCIAL">Confidencial</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Fecha Documento Origen
          </label>
          <input
            type="date"
            {...register('fechaDocumentoOrigen')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>
      </form>
    </Modal>
  );
}
