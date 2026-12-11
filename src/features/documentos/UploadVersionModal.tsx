import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { History, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import { expedientesKeys } from '@/features/expedientes/hooks';
import { formatBytes } from '@/utils/format';
import { documentosApi } from './api';

interface UploadVersionModalProps {
  open: boolean;
  onClose: () => void;
  expedienteId: string;
  documento: {
    id: string;
    titulo: string;
    versionActual: number;
  } | null;
}

export function UploadVersionModal({
  open,
  onClose,
  expedienteId,
  documento,
}: UploadVersionModalProps) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [motivoCambio, setMotivoCambio] = useState('');

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setMotivoCambio('');
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!documento || !file) {
        throw new Error('Selecciona un archivo para la nueva versión.');
      }
      return documentosApi.subirNuevaVersion(documento.id, file, motivoCambio);
    },
    onSuccess: (updated) => {
      toast.success(`Nueva versión v${updated.versionActual} registrada correctamente`);
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.detail(expedienteId) });
      void queryClient.invalidateQueries({ queryKey: ['documento-versiones', updated.id] });
      void queryClient.invalidateQueries({ queryKey: ['documento-url-segura', updated.id] });
      void queryClient.invalidateQueries({ queryKey: ['documento-texto-ocr', updated.id] });
      onClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      toast.error('Debes seleccionar un archivo.');
      return;
    }
    if (motivoCambio.trim().length < 3) {
      toast.error('Indica el motivo del cambio (mínimo 3 caracteres).');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open && documento !== null}
      onClose={onClose}
      title="Subir Nueva Versión de Documento"
      subtitle={
        documento ? `${documento.titulo} (actual v${documento.versionActual})` : undefined
      }
      headerVariant="white"
      icon={<History className="h-4 w-4 text-[#1D4ED8]" />}
      maxWidthClass="max-w-lg"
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
            form="upload-version-form"
            disabled={!file || motivoCambio.trim().length < 3 || mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Registrar v{(documento?.versionActual ?? 1) + 1}
          </button>
        </>
      }
    >
      <form id="upload-version-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Archivo de la nueva versión <span className="text-rose-500">*</span>
          </label>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#1D4ED8] hover:file:bg-blue-100"
          />
          {file && (
            <p className="mt-1.5 text-[11px] text-slate-500">
              Seleccionado: <strong className="text-slate-700">{file.name}</strong> (
              {formatBytes(file.size)})
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="motivoCambio"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Motivo del cambio <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="motivoCambio"
            rows={3}
            value={motivoCambio}
            onChange={(e) => setMotivoCambio(e.target.value)}
            placeholder="Ej. Actualización con firma digital y corrección de folios técnicos..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </form>
    </Modal>
  );
}
