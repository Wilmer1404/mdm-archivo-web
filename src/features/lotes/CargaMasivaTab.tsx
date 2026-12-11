import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  FolderPlus,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ApiClientError, getErrorMessage } from '@/api/errors';
import { DepartamentoCascadeSelect } from '@/components/ui/DepartamentoCascadeSelect';
import { FormatBadge } from '@/components/ui/FormatBadge';
import { useAuth } from '@/features/auth/AuthContext';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { documentosApi } from '@/features/documentos/api';
import { expedientesApi } from '@/features/expedientes/api';
import {
  expedientesKeys,
  useDepartamentos,
  useLotesCatalogo,
  useTiposDocumento,
} from '@/features/expedientes/hooks';
import { NewExpedienteModal } from '@/features/expedientes/NewExpedienteModal';
import type { EstadoIndexacion } from '@/types/api.types';
import { formatBytes } from '@/utils/format';

const ACCEPTED_EXTENSIONS = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.tif,.tiff,.webp';

interface SessionUploadRow {
  localId: string;
  fileName: string;
  extension: string;
  sizeBytes: number;
  uploadProgress: number;
  uploadPhase: 'uploading' | 'done' | 'duplicate' | 'error';
  duplicateReason?: string;
  errorMessage?: string;
  documentoId?: string;
  expedienteId: string;
  ocrStatus: EstadoIndexacion | 'EN_COLA_HTTP';
}

interface CargaMasivaTabProps {
  initialLoteId?: string;
}

function getFileExtension(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? (parts[parts.length - 1] ?? '').toLowerCase() : '';
}

export function CargaMasivaTab({ initialLoteId = '' }: CargaMasivaTabProps) {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedLoteId, setSelectedLoteId] = useState(initialLoteId);
  const [selectedExpedienteId, setSelectedExpedienteId] = useState('');
  const [expSearch, setExpSearch] = useState('');
  const [tipoDocumentoId, setTipoDocumentoId] = useState<number | ''>('');
  const [selectedDepts, setSelectedDepts] = useState<number[]>([]);
  const [deptCandidateId, setDeptCandidateId] = useState<number | ''>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploadingBatch, setIsUploadingBatch] = useState(false);
  const [newExpOpen, setNewExpOpen] = useState(false);

  const [rows, setRows] = useState<SessionUploadRow[]>([]);

  useEffect(() => {
    if (initialLoteId) {
      setSelectedLoteId(initialLoteId);
      setSelectedExpedienteId('');
    }
  }, [initialLoteId]);

  const { data: lotesData } = useLotesCatalogo(true);
  const lotes = lotesData?.items ?? [];
  const { data: tiposDocumento = [] } = useTiposDocumento(true);
  const { data: departamentos = [] } = useDepartamentos(true);

  const deptById = useMemo(
    () => new Map(departamentos.map((d) => [d.id, d])),
    [departamentos],
  );
  const selectedDeptsSet = useMemo(() => new Set(selectedDepts), [selectedDepts]);

  const expedientesQuery = useQuery({
    queryKey: ['expedientes', 'selector-carga', selectedLoteId, expSearch],
    queryFn: () =>
      expedientesApi.listar({
        page: 1,
        limit: 50,
        ...(selectedLoteId ? { loteId: selectedLoteId } : {}),
        ...(expSearch.trim() ? { search: expSearch.trim() } : {}),
      }),
    staleTime: 15_000,
  });

  const expedientes = expedientesQuery.data?.items ?? [];

  // Polling OCR en vivo cada 3s sobre los expedientes con documentos en proceso
  const activeExpedienteIds = useMemo(() => {
    const ids = new Set<string>();
    for (const row of rows) {
      if (
        row.documentoId &&
        (row.ocrStatus === 'PENDIENTE' ||
          row.ocrStatus === 'PROCESANDO' ||
          row.ocrStatus === 'EN_COLA_HTTP')
      ) {
        ids.add(row.expedienteId);
      }
    }
    return Array.from(ids);
  }, [rows]);

  useEffect(() => {
    if (activeExpedienteIds.length === 0) return;

    let cancelled = false;

    async function pollStatuses() {
      const updates = new Map<string, EstadoIndexacion>();
      await Promise.all(
        activeExpedienteIds.map(async (expId) => {
          try {
            const detail = await expedientesApi.obtenerPorId(expId);
            for (const doc of detail.documentos) {
              updates.set(doc.id, doc.estadoIndexacion);
            }
          } catch {
            // Silencioso en polling
          }
        }),
      );

      if (cancelled || updates.size === 0) return;
      setRows((prev) =>
        prev.map((row) => {
          if (!row.documentoId) return row;
          const nextState = updates.get(row.documentoId);
          if (!nextState || nextState === row.ocrStatus) return row;
          return { ...row, ocrStatus: nextState };
        }),
      );
    }

    const timer = window.setInterval(() => {
      void pollStatuses();
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeExpedienteIds]);

  const reprocesarMutation = useMutation({
    mutationFn: (documentoId: string) => documentosApi.reprocesarOcr(documentoId),
    onSuccess: (_res, documentoId) => {
      toast.success('Documento reencolado para procesamiento OCR');
      setRows((prev) =>
        prev.map((row) =>
          row.documentoId === documentoId ? { ...row, ocrStatus: 'PENDIENTE' } : row,
        ),
      );
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  function handleAddDeptAccess() {
    if (deptCandidateId === '') return;
    const numericId = Number(deptCandidateId);
    if (!selectedDepts.includes(numericId)) {
      setSelectedDepts((prev) => [...prev, numericId]);
    }
    setDeptCandidateId('');
  }

  function removeDeptAccess(id: number) {
    setSelectedDepts((prev) => prev.filter((item) => item !== id));
  }

  async function processFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    if (!selectedExpedienteId) {
      toast.error('Selecciona primero un Expediente Destino antes de cargar archivos.');
      return;
    }

    const files = Array.from(fileList).slice(0, 20);
    if (fileList.length > 20) {
      toast.warning('Se procesarán los primeros 20 archivos de esta selección.');
    }

    const batchEntries: { file: File; localId: string }[] = files.map((file, idx) => ({
      file,
      localId: `${Date.now()}-${idx}-${file.name}`,
    }));

    setRows((prev) => [
      ...batchEntries.map(({ file, localId }) => ({
        localId,
        fileName: file.name,
        extension: getFileExtension(file.name),
        sizeBytes: file.size,
        uploadProgress: 0,
        uploadPhase: 'uploading' as const,
        expedienteId: selectedExpedienteId,
        ocrStatus: 'EN_COLA_HTTP' as const,
      })),
      ...prev,
    ]);

    setIsUploadingBatch(true);

    let uploadedCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;

    for (const { file, localId } of batchEntries) {
      try {
        const res = await documentosApi.subirDocumentos(selectedExpedienteId, {
          files: [file],
          ...(tipoDocumentoId !== '' ? { tipoDocumentoId: Number(tipoDocumentoId) } : {}),
          ...(selectedDepts.length > 0 ? { departamentosIds: selectedDepts } : {}),
          onUploadProgress: (pct) => {
            setRows((prev) =>
              prev.map((row) =>
                row.localId === localId ? { ...row, uploadProgress: pct } : row,
              ),
            );
          },
        });

        const accepted = res.aceptados[0];
        const duplicated = res.duplicados[0];
        const errItem = res.errores[0];

        if (accepted) {
          uploadedCount += 1;
          setRows((prev) =>
            prev.map((row) =>
              row.localId === localId
                ? {
                    ...row,
                    uploadProgress: 100,
                    uploadPhase: 'done',
                    documentoId: accepted.id,
                    ocrStatus: accepted.estadoIndexacion,
                  }
                : row,
            ),
          );
        } else if (duplicated) {
          duplicateCount += 1;
          setRows((prev) =>
            prev.map((row) =>
              row.localId === localId
                ? {
                    ...row,
                    uploadProgress: 100,
                    uploadPhase: 'duplicate',
                    duplicateReason: duplicated.motivo,
                    documentoId: duplicated.documentoExistenteId,
                    ocrStatus: 'INDEXADO',
                  }
                : row,
            ),
          );
        } else {
          errorCount += 1;
          setRows((prev) =>
            prev.map((row) =>
              row.localId === localId
                ? {
                    ...row,
                    uploadProgress: 100,
                    uploadPhase: 'error',
                    errorMessage: errItem?.motivo ?? 'Error al procesar archivo',
                    ocrStatus: 'ERROR',
                  }
                : row,
            ),
          );
        }
      } catch (err) {
        const normalized = err instanceof ApiClientError ? err : null;
        if (normalized?.statusCode === 409) {
          duplicateCount += 1;
          setRows((prev) =>
            prev.map((row) =>
              row.localId === localId
                ? {
                    ...row,
                    uploadProgress: 100,
                    uploadPhase: 'duplicate',
                    duplicateReason: normalized.message,
                    ocrStatus: 'INDEXADO',
                  }
                : row,
            ),
          );
        } else {
          errorCount += 1;
          setRows((prev) =>
            prev.map((row) =>
              row.localId === localId
                ? {
                    ...row,
                    uploadProgress: 100,
                    uploadPhase: 'error',
                    errorMessage: getErrorMessage(err),
                    ocrStatus: 'ERROR',
                  }
                : row,
            ),
          );
        }
      }
    }

    setIsUploadingBatch(false);
    void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });
    void queryClient.invalidateQueries({ queryKey: ['lotes'] });

    toast.info(
      `Carga finalizada: ${uploadedCount} subido(s), ${duplicateCount} duplicado(s) omitido(s), ${errorCount} error(es).`,
    );
  }

  const indexadosCount = rows.filter((r) => r.ocrStatus === 'INDEXADO').length;
  const enOcrCount = rows.filter(
    (r) =>
      r.ocrStatus === 'PENDIENTE' ||
      r.ocrStatus === 'PROCESANDO' ||
      r.ocrStatus === 'EN_COLA_HTTP',
  ).length;

  return (
    <div className="space-y-5">
      {/* Tarjeta superior con selectores + Dropzone */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Selector 1: Lote Físico */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Lote Físico (Opcional)
            </label>
            <select
              value={selectedLoteId}
              onChange={(e) => {
                setSelectedLoteId(e.target.value);
                setSelectedExpedienteId('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Todos los expedientes (sin filtrar por lote)</option>
              {lotes.map((lote) => (
                <option key={lote.id} value={lote.id}>
                  {lote.codigoLote} ({lote.anioDocumental})
                  {lote.ubicacionFisica ? ` — ${lote.ubicacionFisica}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Selector 2: Expediente Destino */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700">
                Expediente Destino <span className="text-rose-500">*</span>
              </label>
              <PermissionGate permission="expedientes.crear">
                <button
                  type="button"
                  onClick={() => setNewExpOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  <FolderPlus className="h-3 w-3" />+ Nuevo Expediente
                </button>
              </PermissionGate>
            </div>
            <div className="space-y-1.5">
              <input
                type="search"
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
                placeholder="Filtrar expediente por código o asunto..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
              <select
                value={selectedExpedienteId}
                onChange={(e) => setSelectedExpedienteId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  {expedientesQuery.isFetching
                    ? 'Cargando expedientes...'
                    : 'Seleccionar expediente destino...'}
                </option>
                {expedientes.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.codigoExpediente} — {exp.asunto}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selector 3: Tipo Documental */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Tipo Documental (Opcional)
            </label>
            <select
              value={tipoDocumentoId}
              onChange={(e) =>
                setTipoDocumentoId(e.target.value ? Number(e.target.value) : '')
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Clasificación general</option>
              {tiposDocumento.map((tipo) => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.codigo} — {tipo.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Visibilidad granular opcional con cascada Gerencia / Subgerencia */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Departamentos con Acceso Granular (Opcional — vacío hereda del expediente)
            </span>
            {selectedDepts.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedDepts([])}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
              >
                Limpiar selección
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <DepartamentoCascadeSelect
                value={deptCandidateId}
                onChange={setDeptCandidateId}
                layout="grid"
                gerenciaLabel="Gerencia"
                subgerenciaLabel="Subgerencia (Opcional)"
                gerenciaEmptyLabel="Seleccionar gerencia..."
                subgerenciaEmptyLabel="Aplicar a la Gerencia"
                excludeIds={selectedDeptsSet}
              />
            </div>
            <button
              type="button"
              disabled={deptCandidateId === ''}
              onClick={handleAddDeptAccess}
              className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar
            </button>
          </div>

          {selectedDepts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {selectedDepts.map((id) => {
                const info = deptById.get(id);
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#1D4ED8]"
                  >
                    {info ? `${info.sigla} — ${info.nombre}` : `Área #${id}`}
                    <button
                      type="button"
                      onClick={() => removeDeptAccess(id)}
                      aria-label="Quitar área"
                      className="rounded-full p-0.5 hover:bg-blue-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Zona Drag & Drop */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void processFiles(e.dataTransfer.files);
          }}
          onClick={() => {
            if (!isUploadingBatch) fileInputRef.current?.click();
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-all ${
            isDragging
              ? 'border-[#1D4ED8] bg-blue-50/70'
              : 'border-blue-300 bg-blue-50/20 hover:border-[#1D4ED8] hover:bg-blue-50/40'
          } ${isUploadingBatch ? 'opacity-65 pointer-events-none' : ''}`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100/80 text-[#1D4ED8]">
            {isUploadingBatch ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <UploadCloud className="h-6 w-6" />
            )}
          </div>
          <p className="text-sm font-bold text-slate-900">
            Arrastra aquí múltiples archivos (PDF, Word, Excel, PowerPoint o Imágenes escaneadas)
            o haz clic para seleccionar
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Soporte simultáneo por lotes · Hasta 20 archivos por envío
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS}
            onChange={(e) => {
              void processFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        {/* Aviso inferior SHA-256 */}
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Deduplicación automática SHA-256 activa. El procesamiento OCR se ejecuta en segundo
            plano sin bloquear tu equipo.
          </span>
        </div>
      </section>

      {/* Tabla Cola de Subida e Indexación en Vivo */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-slate-900">
              Cola de Subida e Indexación en Vivo
            </h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {rows.length} {rows.length === 1 ? 'archivo' : 'archivos'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
              {indexadosCount} Indexados
            </span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-semibold text-[#1D4ED8]">
              {enOcrCount} en OCR
            </span>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            Los archivos que subas en esta sesión aparecerán aquí con progreso HTTP en tiempo real,
            validación SHA-256 y estado vivo del worker OCR.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Archivo
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Tamaño
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Progreso
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Duplicados
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Estado Worker OCR
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {rows.map((row) => (
                  <tr key={row.localId} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FormatBadge extension={row.extension} size="xs" />
                        <span className="max-w-xs truncate font-semibold text-slate-800">
                          {row.fileName}
                        </span>
                      </div>
                      {row.errorMessage && (
                        <p className="mt-0.5 text-[11px] text-rose-600">{row.errorMessage}</p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatBytes(row.sizeBytes)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all ${
                              row.uploadPhase === 'error'
                                ? 'bg-rose-500'
                                : row.uploadPhase === 'duplicate'
                                  ? 'bg-amber-500'
                                  : row.uploadProgress === 100
                                    ? 'bg-emerald-600'
                                    : 'bg-[#1D4ED8]'
                            }`}
                            style={{ width: `${row.uploadProgress}%` }}
                          />
                        </div>
                        <span className="font-medium text-slate-700">{row.uploadProgress}%</span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {row.uploadPhase === 'duplicate' ? (
                        <span
                          title={row.duplicateReason}
                          className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
                        >
                          <Copy className="h-3 w-3" />
                          Duplicado omitido
                        </span>
                      ) : row.uploadPhase === 'error' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                          <AlertCircle className="h-3 w-3" />
                          Rechazado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Único
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {row.ocrStatus === 'INDEXADO' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Indexado
                        </span>
                      ) : row.ocrStatus === 'PROCESANDO' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Extrayendo texto...
                        </span>
                      ) : row.ocrStatus === 'PENDIENTE' || row.ocrStatus === 'EN_COLA_HTTP' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          <Clock className="h-3.5 w-3.5" />
                          En cola
                        </span>
                      ) : row.ocrStatus === 'NO_APLICA' ? (
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                          No aplica OCR
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Error
                          </span>
                          {row.documentoId && hasPermission('ocr.reprocesar') && (
                            <button
                              type="button"
                              disabled={reprocesarMutation.isPending}
                              onClick={() => reprocesarMutation.mutate(row.documentoId!)}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Reintentar
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <NewExpedienteModal
        open={newExpOpen}
        onClose={() => setNewExpOpen(false)}
        onCreated={(created) => {
          setSelectedExpedienteId(created.id);
          void queryClient.invalidateQueries({ queryKey: ['expedientes', 'selector-carga'] });
        }}
      />
    </div>
  );
}
