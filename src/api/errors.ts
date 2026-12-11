import axios from 'axios';
import type { ApiErrorResponse } from '@/types/api.types';

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly errorName: string;
  readonly details: string[];
  readonly path?: string;

  constructor(params: {
    message: string;
    statusCode: number;
    errorName: string;
    details?: string[];
    path?: string;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.statusCode = params.statusCode;
    this.errorName = params.errorName;
    this.details = params.details ?? [params.message];
    this.path = params.path;
  }
}

function isApiErrorBody(value: unknown): value is Partial<ApiErrorResponse> {
  return typeof value === 'object' && value !== null;
}

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const statusCode = error.response?.status ?? 0;
    const body = error.response?.data;

    if (isApiErrorBody(body)) {
      const rawMessage = body.message;
      let details: string[];
      let message: string;

      if (Array.isArray(rawMessage)) {
        details = rawMessage.map((item) => String(item));
        message = details.join('. ');
      } else if (typeof rawMessage === 'string' && rawMessage.trim().length > 0) {
        details = [rawMessage];
        message = rawMessage;
      } else {
        message = getFallbackHttpMessage(statusCode);
        details = [message];
      }

      return new ApiClientError({
        message,
        statusCode: typeof body.statusCode === 'number' ? body.statusCode : statusCode,
        errorName: typeof body.error === 'string' ? body.error : error.code ?? 'HttpError',
        details,
        path: typeof body.path === 'string' ? body.path : undefined,
      });
    }

    if (!error.response) {
      return new ApiClientError({
        message: 'No se pudo conectar con el servidor del Archivo Digital. Verifica que el backend esté activo.',
        statusCode: 0,
        errorName: 'NetworkError',
      });
    }

    return new ApiClientError({
      message: getFallbackHttpMessage(statusCode),
      statusCode,
      errorName: error.code ?? 'HttpError',
    });
  }

  if (error instanceof Error) {
    return new ApiClientError({
      message: error.message || 'Ocurrió un error inesperado.',
      statusCode: 0,
      errorName: error.name,
    });
  }

  return new ApiClientError({
    message: 'Ocurrió un error inesperado.',
    statusCode: 0,
    errorName: 'UnknownError',
  });
}

function getFallbackHttpMessage(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return 'La solicitud contiene datos inválidos.';
    case 401:
      return 'Tu sesión ha expirado o las credenciales son incorrectas.';
    case 403:
      return 'No tienes permisos suficientes para realizar esta acción.';
    case 404:
      return 'El recurso solicitado no fue encontrado.';
    case 409:
      return 'Existe un conflicto con un registro existente.';
    case 413:
      return 'El archivo supera el tamaño máximo permitido.';
    case 429:
      return 'Demasiadas solicitudes. Espera unos segundos e intenta nuevamente.';
    case 500:
      return 'Error interno del servidor. Intenta nuevamente más tarde.';
    default:
      return 'Ocurrió un error al comunicarse con el servidor.';
  }
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}
