import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import { expedientesKeys, useTiposDocumento } from '@/features/expedientes/hooks';
import type { UploadDocumentosResult } from '@/types/api.types';
import { formatBytes } from '@/utils/format';
import { documentosApi } from './api';

interface UploadDocumentsModalProps {
  open: boolean;
  onClose: () => void;
  expedienteId: string;
  codigoExpediente: string;
}

const ACCEPTED_EXTENSIONS = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.tif,.tiff,.webp';

export function UploadDocumentsModal({
  open,
  onClose,
  expedienteId,
  codigoExpediente,
}: UploadDocumentsModalProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { data: tiposDocumento = [] } = useTiposDocumento(open);

  const [files, setFiles] = useState<File[]>([]);
  const [tipoDocumentoId, setTipoDocumentoId] = useState<number | ''>('');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [titulo, setTitulo] = useState('');
  const [fechaEmision, setFechaEmision] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<UploadDocumentosResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setFiles([]);
    setTipoDocumentoId('');
    setNumeroDocumento('');
    setTitulo('');
    setFechaEmision('');
    setResult(null);
  }, [open]);

  const uploadMutation = useMutation({
    mutationFn: () =>
      documentosApi.subirDocumentos(expedienteId, {
        files,
        ...(tipoDocumentoId !== '' ? { tipoDocumentoId: Number(tipoDocumentoId) } : {}),
        ...(numeroDocumento.trim() ? { numeroDocumento: numeroDocumento.trim() } : {}),
        ...(files.length === 1 && titulo.trim() ? { titulo: titulo.trim() } : {}),
        ...(fechaEmision ? { fechaEmision } : {}),
      }),
    onSuccess: (res) => {
      setResult(res);
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.detail(expedienteId) });
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });

      if (res.aceptados.length > 0 && res.duplicados.length === 0 && res.errores.length === 0) {
        toast.success(
          `${res.aceptados.length} ${
            res.aceptados.length === 1 ? 'documento cargado' : 'documentos cargados'
          } y encolados para OCR`,
        );
        onClose();
      } else if (res.aceptados.length > 0) {
        toast.info(
          `Cargados: ${res.aceptados.length}. Duplicados: ${res.duplicados.length}. Errores: ${res.errores.length}.`,
        );
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  function appendFiles(fileList: FileList | null) {
    if (!fileList) return;
    const next = Array.from(fileList);
    setFiles((prev) => {
      const merged = [...prev, ...next].slice(0, 20);
      if (prev.length + next.length > 20) {
        toast.warning('Solo se permiten hasta 20 archivos por carga.');
      }
      return merged;
    });
    setResult(null);
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Subir Documentos al Expediente"
      subtitle={codigoExpediente}
      headerVariant="navy"
      icon={<FileUp className="h-5 w-5 text-blue-300" />}
      maxWidthClass="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {result ? 'Cerrar' : 'Cancelar'}
          </button>
          <button
            type="button"
            disabled={files.length === 0 || uploadMutation.isPending}
            onClick={() => uploadMutation.mutate()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploadMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            Subir {files.length > 0 ? `(${files.length})` : ''}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            appendFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? 'border-[#1D4ED8] bg-blue-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
          }`}
        >
          <UploadCloud className="h-8 w-8 text-[#1D4ED8]" />
          <p className="mt-2 text-sm font-semibold text-slate-800">
            Arrastra archivos aquí o haz clic para seleccionar
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Formatos soportados: PDF, DOCX, XLSX, PPTX, JPG, PNG, TIFF, WEBP (máx. 20 archivos)
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS}
            onChange={(e) => {
              appendFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        {/* Lista de archivos seleccionados */}
        {files.length > 0 && (
          <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2.5">
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${file.size}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-1.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800">{file.name}</p>
                  <p className="text-[11px] text-slate-500">{formatBytes(file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  aria-label={`Quitar ${file.name}`}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Metadatos opcionales */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tipo de Documento
            </label>
            <select
              value={tipoDocumentoId}
              onChange={(e) =>
                setTipoDocumentoId(e.target.value ? Number(e.target.value) : '')
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            >
              <option value="">Opcional (clasificación general)</option>
              {tiposDocumento.map((tipo) => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.codigo} — {tipo.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Fecha de Emisión
            </label>
            <input
              type="date"
              value={fechaEmision}
              onChange={(e) => setFechaEmision(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              N° de Documento (opcional)
            </label>
            <input
              type="text"
              value={numeroDocumento}
              onChange={(e) => setNumeroDocumento(e.target.value)}
              placeholder="Ej. INF-042-2026-GDU-MDM"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            />
          </div>

          {files.length <= 1 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Título Descriptivo (opcional)
              </label>
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Si se omite, usa el nombre del archivo"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
          )}
        </div>

        {/* Reporte parcial si hubo duplicados o errores */}
        {result && (result.duplicados.length > 0 || result.errores.length > 0) && (
          <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
            {result.aceptados.length > 0 && (
              <p className="flex items-center gap-1.5 font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {result.aceptados.length} archivo(s) cargado(s) correctamente.
              </p>
            )}
            {result.duplicados.map((dup) => (
              <p key={dup.hashSha256} className="flex items-start gap-1.5 text-amber-800">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong>{dup.nombreOriginal}:</strong> {dup.motivo}
                </span>
              </p>
            ))}
            {result.errores.map((err, i) => (
              <p key={i} className="flex items-start gap-1.5 text-rose-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong>{err.nombreOriginal}:</strong> {err.motivo}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
