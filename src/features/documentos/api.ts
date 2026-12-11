import { apiRequest, cleanQueryParams } from '@/api/client';
import type {
  DocumentoResponse,
  DocumentoTextoOcrResponse,
  DocumentoVersionResponse,
  ModoUrlSegura,
  ReprocesarOcrResponse,
  UploadDocumentosResult,
  UrlSeguraResponse,
} from '@/types/api.types';

export interface UploadDocumentosInput {
  files: File[];
  tipoDocumentoId?: number;
  numeroDocumento?: string;
  titulo?: string;
  fechaEmision?: string;
  departamentosIds?: number[];
  onUploadProgress?: (percent: number) => void;
}

export const documentosApi = {
  subirDocumentos(
    expedienteId: string,
    input: UploadDocumentosInput,
  ): Promise<UploadDocumentosResult> {
    const formData = new FormData();
    for (const file of input.files) {
      formData.append('files', file);
    }
    if (input.tipoDocumentoId !== undefined) {
      formData.append('tipoDocumentoId', String(input.tipoDocumentoId));
    }
    if (input.numeroDocumento && input.numeroDocumento.trim().length > 0) {
      formData.append('numeroDocumento', input.numeroDocumento.trim());
    }
    if (input.titulo && input.titulo.trim().length > 0) {
      formData.append('titulo', input.titulo.trim());
    }
    if (input.fechaEmision && input.fechaEmision.trim().length > 0) {
      formData.append('fechaEmision', input.fechaEmision.trim());
    }
    if (input.departamentosIds && input.departamentosIds.length > 0) {
      formData.append('departamentosIds', JSON.stringify(input.departamentosIds));
    }

    return apiRequest<UploadDocumentosResult>({
      method: 'POST',
      url: `/expedientes/${expedienteId}/documentos`,
      data: formData,
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120_000,
      onUploadProgress: input.onUploadProgress
        ? (event) => {
            if (!event.total) return;
            const pct = Math.min(100, Math.round((event.loaded * 100) / event.total));
            input.onUploadProgress?.(pct);
          }
        : undefined,
    });
  },

  obtenerPorId(id: string): Promise<DocumentoResponse> {
    return apiRequest<DocumentoResponse>({
      method: 'GET',
      url: `/documentos/${id}`,
    });
  },

  subirNuevaVersion(
    documentoId: string,
    file: File,
    motivoCambio: string,
  ): Promise<DocumentoResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('motivoCambio', motivoCambio.trim());

    return apiRequest<DocumentoResponse>({
      method: 'POST',
      url: `/documentos/${documentoId}/versiones`,
      data: formData,
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120_000,
    });
  },

  listarVersiones(documentoId: string): Promise<DocumentoVersionResponse[]> {
    return apiRequest<DocumentoVersionResponse[]>({
      method: 'GET',
      url: `/documentos/${documentoId}/versiones`,
    });
  },

  obtenerTextoOcr(documentoId: string): Promise<DocumentoTextoOcrResponse> {
    return apiRequest<DocumentoTextoOcrResponse>({
      method: 'GET',
      url: `/documentos/${documentoId}/texto-ocr`,
    });
  },

  generarUrlSegura(
    documentoId: string,
    modo: ModoUrlSegura = 'previsualizar',
    version?: number,
  ): Promise<UrlSeguraResponse> {
    return apiRequest<UrlSeguraResponse>({
      method: 'GET',
      url: `/documentos/${documentoId}/url-segura`,
      params: cleanQueryParams({ modo, version }),
    });
  },

  eliminar(documentoId: string): Promise<{ id: string; eliminado: boolean }> {
    return apiRequest<{ id: string; eliminado: boolean }>({
      method: 'DELETE',
      url: `/documentos/${documentoId}`,
    });
  },

  reprocesarOcr(documentoId: string): Promise<ReprocesarOcrResponse> {
    return apiRequest<ReprocesarOcrResponse>({
      method: 'POST',
      url: `/ocr/reprocesar/${documentoId}`,
    });
  },
};
