import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  RotateCw,
  ScanText,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { FormatBadge } from '@/components/ui/FormatBadge';
import { OcrStatusBadge } from '@/components/ui/OcrStatusBadge';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { expedientesKeys } from '@/features/expedientes/hooks';
import type { EstadoIndexacion, MetodoExtraccion } from '@/types/api.types';
import { formatDateTime } from '@/utils/format';
import { documentosApi } from './api';

export interface ViewerDocumentSummary {
  id: string;
  titulo: string;
  nombreOriginal: string;
  extension: string;
  mimeType: string;
  estadoIndexacion: EstadoIndexacion;
  versionActual?: number;
}

interface DocumentViewerProps {
  documento: ViewerDocumentSummary | null;
  expedienteId?: string;
  version?: number;
  initialTab?: 'preview' | 'ocr';
}

const METODO_LABELS: Record<MetodoExtraccion, string> = {
  TIKA_NATIVO: 'Apache Tika Nativo',
  TESSERACT_OCR: 'Tesseract OCR',
  HIBRIDO: 'Híbrido (Tika + Tesseract)',
};

function isPdf(mimeType: string, extension: string): boolean {
  return mimeType === 'application/pdf' || extension.toLowerCase() === 'pdf';
}

function isImage(mimeType: string, extension: string): boolean {
  const ext = extension.toLowerCase();
  return (
    mimeType.startsWith('image/') ||
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext)
  );
}

export function DocumentViewer({
  documento,
  expedienteId,
  version,
  initialTab = 'preview',
}: DocumentViewerProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'preview' | 'ocr'>(initialTab);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setZoom(100);
    setRotation(0);
    setCopied(false);
    setActiveTab(initialTab);
  }, [documento?.id, version, initialTab]);

  const docId = documento?.id ?? '';

  const previewQuery = useQuery({
    queryKey: ['documento-url-segura', docId, 'previsualizar', version ?? 'latest'],
    queryFn: () => documentosApi.generarUrlSegura(docId, 'previsualizar', version),
    enabled: Boolean(docId) && activeTab === 'preview',
    staleTime: 60_000,
    retry: 1,
  });

  const ocrQuery = useQuery({
    queryKey: ['documento-texto-ocr', docId],
    queryFn: () => documentosApi.obtenerTextoOcr(docId),
    enabled: Boolean(docId) && activeTab === 'ocr',
    refetchInterval: (query) => {
      const estado = query.state.data?.estadoIndexacion;
      return estado === 'PENDIENTE' || estado === 'PROCESANDO' ? 4000 : false;
    },
  });

  const reprocesarMutation = useMutation({
    mutationFn: () => documentosApi.reprocesarOcr(docId),
    onSuccess: () => {
      toast.success('Documento reencolado para procesamiento OCR');
      void queryClient.invalidateQueries({ queryKey: ['documento-texto-ocr', docId] });
      if (expedienteId) {
        void queryClient.invalidateQueries({ queryKey: expedientesKeys.detail(expedienteId) });
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  async function handleSecureDownload() {
    if (!documento) return;
    setDownloading(true);
    try {
      const res = await documentosApi.generarUrlSegura(documento.id, 'descargar', version);
      const link = document.createElement('a');
      link.href = res.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = res.nombreOriginal;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Descarga segura iniciada: ${res.nombreOriginal}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  async function handleCopyOcrText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Texto OCR copiado al portapapeles');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('No se pudo copiar el texto al portapapeles.');
    }
  }

  if (!documento) {
    return (
      <div className="flex h-full min-h-[520px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center">
        <FileText className="h-10 w-10 text-slate-300" />
        <p className="mt-3 text-sm font-semibold text-slate-700">
          Selecciona un documento para previsualizar
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Haz clic en cualquiera de los archivos del expediente para inspeccionar su contenido o
          texto extraído OCR.
        </p>
      </div>
    );
  }

  const pdfDoc = isPdf(documento.mimeType, documento.extension);
  const imageDoc = isImage(documento.mimeType, documento.extension);
  const currentOcrState = ocrQuery.data?.estadoIndexacion ?? documento.estadoIndexacion;

  return (
    <div className="flex h-full min-h-[560px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      {/* Barra superior de controles + switch Vista Previa / Texto Extraído OCR */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Controles de zoom y rotación */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 25))}
              disabled={activeTab !== 'preview' || zoom <= 50}
              aria-label="Alejar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[46px] text-center text-xs font-semibold text-slate-700">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(200, z + 25))}
              disabled={activeTab !== 'preview' || zoom >= 200}
              aria-label="Acercar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <div className="mx-1 h-5 w-px bg-slate-200" />

            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              disabled={activeTab !== 'preview' || !imageDoc}
              title={
                imageDoc
                  ? 'Rotar imagen 90°'
                  : 'Rotación disponible para documentos de imagen'
              }
              aria-label="Rotar documento"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            {version !== undefined && (
              <span className="ml-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] border border-blue-200">
                Versión v{version}
              </span>
            )}
          </div>

          {/* Botón Descargar seguro */}
          <PermissionGate permission="documentos.descargar">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleSecureDownload()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" />
              ) : (
                <Download className="h-3.5 w-3.5 text-[#1D4ED8]" />
              )}
              Descargar seguro
            </button>
          </PermissionGate>
        </div>

        {/* Switch segmentado */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'preview'
                  ? 'bg-[#1D4ED8] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vista Previa
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ocr')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'ocr'
                  ? 'bg-[#1D4ED8] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ScanText className="h-3.5 w-3.5" />
              Texto Extraído OCR
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <FormatBadge extension={documento.extension} size="xs" />
            <span className="truncate max-w-[240px] font-medium text-slate-700">
              {documento.nombreOriginal}
            </span>
          </div>
        </div>
      </div>

      {/* Cuerpo del visor */}
      <div className="flex-1 overflow-auto bg-slate-100/70">
        {activeTab === 'preview' ? (
          previewQuery.isLoading ? (
            <div className="flex h-full min-h-[460px] flex-col items-center justify-center gap-2.5">
              <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
              <p className="text-xs font-medium text-slate-500">
                Generando enlace seguro prefirmado...
              </p>
            </div>
          ) : previewQuery.isError ? (
            <div className="flex h-full min-h-[460px] flex-col items-center justify-center p-8 text-center">
              <AlertCircle className="h-8 w-8 text-rose-500" />
              <p className="mt-2 text-sm font-semibold text-slate-800">
                No se pudo cargar la vista previa
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                {getErrorMessage(previewQuery.error)}
              </p>
              <button
                type="button"
                onClick={() => void previewQuery.refetch()}
                className="mt-4 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                Reintentar
              </button>
            </div>
          ) : previewQuery.data ? (
            pdfDoc ? (
              <div className="h-full min-h-[540px] w-full overflow-auto p-3">
                <div
                  className="mx-auto h-full min-h-[520px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-all"
                  style={{ width: `${Math.min(100, Math.max(55, zoom))}%` }}
                >
                  <iframe
                    src={previewQuery.data.url}
                    title={documento.titulo}
                    className="h-[540px] w-full border-0"
                  />
                </div>
              </div>
            ) : imageDoc ? (
              <div className="flex h-full min-h-[520px] items-center justify-center overflow-auto p-6">
                <img
                  src={previewQuery.data.url}
                  alt={documento.titulo}
                  className="max-h-[520px] max-w-full rounded-lg border border-slate-200 bg-white shadow-sm transition-transform duration-200"
                  style={{
                    transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                  }}
                />
              </div>
            ) : (
              /* Documentos Office (DOCX, XLSX, PPTX) u otros binarios */
              <div className="flex h-full min-h-[480px] items-center justify-center p-6">
                <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 text-center shadow-xs">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1D4ED8]">
                    <FileSpreadsheet className="h-7 w-7" />
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <FormatBadge extension={documento.extension} />
                    <OcrStatusBadge estado={documento.estadoIndexacion} compact />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900 break-words">
                    {documento.titulo}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 break-all">
                    {documento.nombreOriginal}
                  </p>
                  <p className="mt-3 text-xs text-slate-500 leading-relaxed">
                    Los archivos de Microsoft Office ({documento.extension.toUpperCase()}) no se
                    renderizan nativamente en el navegador. Puedes descargarlo de forma segura o
                    leer su contenido indexado en la pestaña de Texto OCR.
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <PermissionGate permission="documentos.descargar">
                      <button
                        type="button"
                        disabled={downloading}
                        onClick={() => void handleSecureDownload()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Descargar seguro
                      </button>
                    </PermissionGate>
                    <button
                      type="button"
                      onClick={() => setActiveTab('ocr')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ScanText className="h-3.5 w-3.5 text-[#1D4ED8]" />
                      Ver Texto Extraído OCR
                    </button>
                  </div>
                </div>
              </div>
            )
          ) : null
        ) : /* Pestaña Texto Extraído OCR */
        ocrQuery.isLoading ? (
          <div className="flex h-full min-h-[460px] flex-col items-center justify-center gap-2.5">
            <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
            <p className="text-xs font-medium text-slate-500">
              Consultando contenido extraído por OCR / Apache Tika...
            </p>
          </div>
        ) : ocrQuery.isError ? (
          <div className="flex h-full min-h-[460px] flex-col items-center justify-center p-8 text-center">
            <AlertCircle className="h-8 w-8 text-rose-500" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              Error al obtener texto OCR
            </p>
            <p className="mt-1 text-xs text-slate-500">{getErrorMessage(ocrQuery.error)}</p>
          </div>
        ) : (
          <div className="flex h-full flex-col p-4 space-y-3">
            {/* Cabecera de metadatos OCR */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <OcrStatusBadge estado={currentOcrState} />
                {ocrQuery.data?.metodoExtraccion && (
                  <span className="text-slate-600">
                    Método:{' '}
                    <strong className="font-semibold text-slate-900">
                      {METODO_LABELS[ocrQuery.data.metodoExtraccion]}
                    </strong>
                  </span>
                )}
                {ocrQuery.data?.confianzaOcr !== null &&
                  ocrQuery.data?.confianzaOcr !== undefined && (
                    <span className="text-slate-600">
                      Confianza:{' '}
                      <strong className="font-semibold text-emerald-700">
                        {ocrQuery.data.confianzaOcr.toFixed(1)}%
                      </strong>
                    </span>
                  )}
                {ocrQuery.data?.procesadoEn && (
                  <span className="text-slate-500">
                    Procesado: {formatDateTime(ocrQuery.data.procesadoEn)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {ocrQuery.data?.textoExtraido && (
                  <button
                    type="button"
                    onClick={() => void handleCopyOcrText(ocrQuery.data!.textoExtraido)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                        Copiar texto
                      </>
                    )}
                  </button>
                )}

                {currentOcrState === 'ERROR' && (
                  <PermissionGate permission="ocr.reprocesar">
                    <button
                      type="button"
                      disabled={reprocesarMutation.isPending}
                      onClick={() => reprocesarMutation.mutate()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 transition-colors"
                    >
                      {reprocesarMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Reprocesar OCR
                    </button>
                  </PermissionGate>
                )}
              </div>
            </div>

            {/* Contenido textual extraído */}
            <div className="flex-1 overflow-auto rounded-lg border border-slate-200 bg-white p-4">
              {currentOcrState === 'PENDIENTE' || currentOcrState === 'PROCESANDO' ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    Extracción OCR en progreso...
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    El motor Tika/Tesseract está procesando este documento. Esta vista se
                    actualizará automáticamente.
                  </p>
                </div>
              ) : ocrQuery.data?.textoExtraido && ocrQuery.data.textoExtraido.trim().length > 0 ? (
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
                  {ocrQuery.data.textoExtraido}
                </pre>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <ScanText className="h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    Sin texto extraído disponible
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    {currentOcrState === 'ERROR'
                      ? 'Ocurrió un error al procesar este documento. Si cuentas con permiso, puedes solicitar el reprocesamiento OCR.'
                      : 'Este archivo no contiene texto indexable o su tipo de documento no requiere OCR.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
