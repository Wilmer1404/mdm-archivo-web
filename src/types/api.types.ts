// =============================================================================
// ENUMS DEL DOMINIO (sincronizados 100 % con prisma/schema.prisma)
// =============================================================================

export type PlataformaToken = 'WEB' | 'ANDROID' | 'IOS';

export type TipoPersona = 'NATURAL' | 'JURIDICA' | 'ENTIDAD';

export type TipoDocumentoIdentidad = 'DNI' | 'RUC' | 'CE' | 'PASAPORTE';

export type EstadoLote = 'ABIERTO' | 'EN_PROCESO' | 'CERRADO' | 'VERIFICADO';

export type PrioridadExpediente = 'BAJA' | 'NORMAL' | 'ALTA' | 'URGENTE';

export type EstadoExpediente =
  | 'REGISTRADO'
  | 'EN_TRAMITE'
  | 'OBSERVADO'
  | 'APROBADO'
  | 'ARCHIVADO'
  | 'ANULADO';

export type NivelConfidencialidad = 'PUBLICO' | 'INTERNO' | 'RESERVADO' | 'CONFIDENCIAL';

export type EstadoIndexacion = 'PENDIENTE' | 'PROCESANDO' | 'INDEXADO' | 'ERROR' | 'NO_APLICA';

export type TipoVinculoDepartamento = 'PROPIETARIO' | 'ASIGNADO' | 'COPIA' | 'CONSULTA';

export type TipoVinculoDerivacion = Exclude<TipoVinculoDepartamento, 'PROPIETARIO'>;

export type NivelAccesoDocumento = 'LECTURA' | 'DESCARGA' | 'EDICION';

export type EstadoDerivacion = 'ENVIADO' | 'RECIBIDO' | 'RECHAZADO';

export type MetodoExtraccion = 'TIKA_NATIVO' | 'TESSERACT_OCR' | 'HIBRIDO';

export type EstadoColaIndexacion =
  | 'EN_COLA'
  | 'PROCESANDO'
  | 'COMPLETADO'
  | 'FALLIDO'
  | 'REINTENTANDO';

export type BandejaDerivaciones = 'recibidos' | 'enviados' | 'todos';

export type ModoUrlSegura = 'previsualizar' | 'descargar';

// =============================================================================
// ENVOLTORIO ESTÁNDAR Y PAGINACIÓN
// =============================================================================

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

// =============================================================================
// AUTENTICACIÓN
// =============================================================================

export interface AuthenticatedUserDepartamento {
  id: number;
  sigla: string;
  nombre: string;
  esJefeArea: boolean;
}

export interface AuthUsuarioPerfil {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  correo: string;
  cargo: string | null;
  activo: boolean;
  ultimoAcceso: string | null;
  rol: {
    id: number;
    codigo: string;
    nombre: string;
  };
  permisos: string[];
  departamentos: AuthenticatedUserDepartamento[];
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  usuario: AuthUsuarioPerfil;
}

export interface LoginPayload {
  dni: string;
  password: string;
  plataforma: PlataformaToken;
  dispositivoInfo?: string;
}

export interface RefreshTokenPayload {
  refreshToken: string;
}

export interface LogoutPayload {
  refreshToken?: string;
}

// =============================================================================
// DEPARTAMENTOS Y CATÁLOGOS
// =============================================================================

export interface DepartamentoResponse {
  id: number;
  padreId: number | null;
  sigla: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  creadoEn: string;
  padre: {
    id: number;
    sigla: string;
    nombre: string;
  } | null;
  _count: {
    usuarios: number;
    expedientes: number;
    hijos: number;
  };
}

export interface AdministradoResponse {
  id: string;
  tipoPersona: TipoPersona;
  tipoDocumento: TipoDocumentoIdentidad;
  numeroDocumento: string;
  nombreRazonSocial: string;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  creadoEn: string;
}

export interface CreateAdministradoPayload {
  tipoPersona: TipoPersona;
  tipoDocumento: TipoDocumentoIdentidad;
  numeroDocumento: string;
  nombreRazonSocial: string;
  telefono?: string;
  correo?: string;
  direccion?: string;
}

export interface TipoDocumentoResponse {
  id: number;
  codigo: string;
  nombre: string;
  requiereOcr: boolean;
  activo: boolean;
}

export interface EtiquetaResponse {
  id: number;
  nombre: string;
  colorHex: string;
}

export interface CreateEtiquetaPayload {
  nombre: string;
  colorHex?: string;
}

export interface LoteResponse {
  id: string;
  codigoLote: string;
  anioDocumental: number;
  ubicacionFisica: string | null;
  totalEstimado: number;
  totalProcesado: number;
  porcentajeAvance: number;
  estado: EstadoLote;
  creadoEn: string;
  cerradoEn: string | null;
  departamento: { id: number; sigla: string; nombre: string } | null;
  responsable: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
    correo: string;
  };
  totalExpedientes: number;
}

// =============================================================================
// EXPEDIENTES
// =============================================================================

export interface ResumenOcrExpediente {
  indexados: number;
  pendientes: number;
  procesando: number;
  errores: number;
  noAplica: number;
}

export interface ExpedienteDepartamentoResponse {
  id: number;
  sigla: string;
  nombre: string;
  tipoVinculo: TipoVinculoDepartamento;
  puedeEditar: boolean;
  asignadoEn: string;
}

export interface ExpedienteListItem {
  id: string;
  codigoExpediente: string;
  anio: number;
  asunto: string;
  descripcion: string | null;
  prioridad: PrioridadExpediente;
  estado: EstadoExpediente;
  nivelConfidencialidad: NivelConfidencialidad;
  foliosTotales: number;
  fechaDocumentoOrigen: string | null;
  creadoEn: string;
  actualizadoEn: string;
  administrado: {
    id: string;
    tipoDocumento: string;
    numeroDocumento: string;
    nombreRazonSocial: string;
  } | null;
  departamentos: ExpedienteDepartamentoResponse[];
  etiquetas: EtiquetaResponse[];
  totalDocumentos: number;
  extensiones: string[];
  resumenOcr: ResumenOcrExpediente;
}

export interface ExpedienteDocumentoItem {
  id: string;
  numeroDocumento: string | null;
  titulo: string;
  nombreOriginal: string;
  extension: string;
  mimeType: string;
  tamanoBytes: number;
  versionActual: number;
  estadoIndexacion: EstadoIndexacion;
  fechaEmision: string | null;
  creadoEn: string;
  tipoDocumento: { id: number; codigo: string; nombre: string } | null;
  accesoRestringido: boolean;
}

export interface ExpedienteDetail {
  id: string;
  codigoExpediente: string;
  anio: number;
  asunto: string;
  descripcion: string | null;
  prioridad: PrioridadExpediente;
  estado: EstadoExpediente;
  nivelConfidencialidad: NivelConfidencialidad;
  foliosTotales: number;
  fechaDocumentoOrigen: string | null;
  creadoEn: string;
  actualizadoEn: string;
  administrado: {
    id: string;
    tipoPersona: string;
    tipoDocumento: string;
    numeroDocumento: string;
    nombreRazonSocial: string;
    telefono: string | null;
    correo: string | null;
  } | null;
  lote: {
    id: string;
    codigoLote: string;
    anioDocumental: number;
    estado: string;
  } | null;
  registradoPor: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
  };
  actualizadoPor: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
  } | null;
  departamentos: ExpedienteDepartamentoResponse[];
  etiquetas: EtiquetaResponse[];
  documentos: ExpedienteDocumentoItem[];
  totalDocumentos: number;
  totalDerivaciones: number;
}

export interface ExpedientesResumenKpi {
  totalExpedientesActivos: number;
  totalDocumentos: number;
  documentosIndexados: number;
  documentosPendientesOProcesando: number;
  documentosErrorOcr: number;
  porcentajeAvanceLotes: number;
}

export interface QueryExpedientesParams {
  page?: number;
  limit?: number;
  search?: string;
  anio?: number;
  estado?: EstadoExpediente;
  prioridad?: PrioridadExpediente;
  departamentoId?: number;
  administradoId?: string;
  loteId?: string;
  etiquetaId?: number;
  extension?: string;
}

export interface ExpedienteDepartamentoInput {
  departamentoId: number;
  tipoVinculo: TipoVinculoDepartamento;
  puedeEditar?: boolean;
}

export interface CreateExpedientePayload {
  codigoExpediente?: string;
  anio?: number;
  asunto: string;
  descripcion?: string;
  administradoId?: string | null;
  loteId?: string | null;
  prioridad?: PrioridadExpediente;
  estado?: EstadoExpediente;
  nivelConfidencialidad?: NivelConfidencialidad;
  foliosTotales?: number;
  fechaDocumentoOrigen?: string | null;
  departamentos?: ExpedienteDepartamentoInput[];
  etiquetasIds?: number[];
}

export interface UpdateExpedientePayload {
  asunto?: string;
  descripcion?: string | null;
  administradoId?: string | null;
  loteId?: string | null;
  prioridad?: PrioridadExpediente;
  estado?: EstadoExpediente;
  nivelConfidencialidad?: NivelConfidencialidad;
  foliosTotales?: number;
  fechaDocumentoOrigen?: string | null;
  etiquetasIds?: number[];
}

export interface AsignarDepartamentoExpedientePayload {
  departamentoId: number;
  tipoVinculo: TipoVinculoDepartamento;
  puedeEditar?: boolean;
}

// =============================================================================
// DOCUMENTOS Y OCR
// =============================================================================

export interface DocumentoDepartamentoAcceso {
  id: number;
  sigla: string;
  nombre: string;
  nivelAcceso: NivelAccesoDocumento;
  asignadoEn: string;
}

export interface DocumentoResponse {
  id: string;
  expedienteId: string;
  numeroDocumento: string | null;
  titulo: string;
  nombreOriginal: string;
  extension: string;
  mimeType: string;
  tamanoBytes: number;
  bucketMinio: string;
  objetoKeyMinio: string;
  hashSha256: string;
  numeroPaginas: number | null;
  versionActual: number;
  estadoIndexacion: EstadoIndexacion;
  fechaEmision: string | null;
  creadoEn: string;
  actualizadoEn: string;
  tipoDocumento: {
    id: number;
    codigo: string;
    nombre: string;
    requiereOcr: boolean;
  } | null;
  subidoPor: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
  };
  departamentos: DocumentoDepartamentoAcceso[];
  accesoRestringido: boolean;
  totalVersiones: number;
}

export interface DocumentoVersionResponse {
  id: string;
  documentoId: string;
  numeroVersion: number;
  objetoKeyMinio: string;
  hashSha256: string;
  tamanoBytes: number;
  motivoCambio: string | null;
  creadoEn: string;
  subidoPor: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
  };
}

export interface UploadDuplicadoItem {
  nombreOriginal: string;
  hashSha256: string;
  documentoExistenteId: string;
  motivo: string;
}

export interface UploadErrorItem {
  nombreOriginal: string;
  motivo: string;
}

export interface UploadDocumentosResult {
  aceptados: DocumentoResponse[];
  duplicados: UploadDuplicadoItem[];
  errores: UploadErrorItem[];
}

export interface UrlSeguraResponse {
  url: string;
  expiresInSeconds: number;
  nombreOriginal: string;
  mimeType: string;
  modo: ModoUrlSegura;
  version: number;
}

export interface DocumentoTextoOcrResponse {
  documentoId: string;
  estadoIndexacion: EstadoIndexacion;
  textoExtraido: string;
  metodoExtraccion: MetodoExtraccion | null;
  confianzaOcr: number | null;
  idiomaDetectado: string | null;
  procesadoEn: string | null;
}

export interface ReprocesarOcrResponse {
  documentoId: string;
  colaId: string;
  jobIdBullmq: string;
  estado: string;
}

// =============================================================================
// DERIVACIONES
// =============================================================================

export interface DerivarExpedientePayload {
  departamentoOrigenId: number;
  departamentoDestinoId: number;
  tipoVinculo: TipoVinculoDerivacion;
  puedeEditar?: boolean;
  observacion?: string;
}

export interface DerivacionResponse {
  id: string;
  estado: EstadoDerivacion;
  observacion: string | null;
  fechaEnvio: string;
  fechaRecepcion: string | null;
  expediente: {
    id: string;
    codigoExpediente: string;
    anio: number;
    asunto: string;
    estado: EstadoExpediente;
    prioridad: PrioridadExpediente;
  };
  departamentoOrigen: {
    id: number;
    sigla: string;
    nombre: string;
  };
  departamentoDestino: {
    id: number;
    sigla: string;
    nombre: string;
  };
  usuarioEnvia: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
  };
  usuarioRecibe: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
  } | null;
}

// =============================================================================
// BÚSQUEDA FULL-TEXT
// =============================================================================

export interface QueryBusquedaParams {
  q: string;
  anioDesde?: number;
  anioHasta?: number;
  departamentoIds?: number[];
  extensiones?: string[];
  estadoExpediente?: EstadoExpediente;
  soloOcr?: boolean;
  page?: number;
  limit?: number;
}

export interface BusquedaDepartamentoChip {
  id: number;
  sigla: string;
  nombre: string;
}

export interface BusquedaItem {
  documentoId: string;
  expedienteId: string;
  codigoExpediente: string;
  anio: number;
  asunto: string;
  estadoExpediente: EstadoExpediente;
  titulo: string;
  numeroDocumento: string | null;
  nombreOriginal: string;
  extension: string;
  mimeType: string;
  tamanoBytes: number;
  estadoIndexacion: EstadoIndexacion;
  metodoExtraccion: MetodoExtraccion | null;
  relevancia: number;
  porcentajeCoincidencia: number;
  fragmento: string;
  departamentos: BusquedaDepartamentoChip[];
  creadoEn: string;
}

export interface FacetAnioItem {
  anio: number;
  total: number;
}

export interface FacetExtensionItem {
  extension: string;
  total: number;
}

export interface FacetDepartamentoItem {
  id: number;
  sigla: string;
  nombre: string;
  total: number;
}

export interface BusquedaFacets {
  porAnio: FacetAnioItem[];
  porExtension: FacetExtensionItem[];
  porDepartamento: FacetDepartamentoItem[];
}

export interface BusquedaResponse {
  items: BusquedaItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  elapsedMs: number;
  facets: BusquedaFacets;
}

// =============================================================================
// AUDITORÍA (RESUMEN EN DETALLE)
// =============================================================================

export interface AuditoriaEventoResponse {
  id: string;
  accion: string;
  entidadTipo: string;
  entidadId: string | null;
  detalleJson: Record<string, unknown> | null;
  ipOrigen: string | null;
  userAgent: string | null;
  creadoEn: string;
  usuario: {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
    correo: string;
  } | null;
  departamento: {
    id: number;
    sigla: string;
    nombre: string;
  } | null;
}

// =============================================================================
// LOTES DE DIGITALIZACIÓN (SPRINT 4B)
// =============================================================================

export interface ResumenCampanaAnio {
  anioDocumental: number;
  totalLotes: number;
  lotesCerradosOVerificados: number;
  totalEstimado: number;
  totalProcesado: number;
  porcentajeAvance: number;
}

export interface ResumenCampanaResponse {
  totalLotes: number;
  lotesAbiertos: number;
  lotesEnProceso: number;
  lotesCerrados: number;
  lotesVerificados: number;
  lotesCerradosOVerificados: number;
  totalEstimado: number;
  totalProcesado: number;
  porcentajeGlobal: number;
  porAnio: ResumenCampanaAnio[];
}

export interface QueryLotesParams {
  page?: number;
  limit?: number;
  anioDocumental?: number;
  departamentoId?: number;
  estado?: EstadoLote;
  responsableId?: string;
  search?: string;
}

export interface CreateLotePayload {
  codigoLote: string;
  anioDocumental: number;
  departamentoId?: number | null;
  ubicacionFisica?: string;
  totalEstimado?: number;
  responsableId?: string;
}

export interface UpdateLotePayload {
  ubicacionFisica?: string | null;
  totalEstimado?: number;
  totalProcesado?: number;
  departamentoId?: number | null;
  responsableId?: string;
  estado?: EstadoLote;
}

// =============================================================================
// DERIVACIONES — CONSULTAS Y RECHAZO (SPRINT 4B)
// =============================================================================

export interface QueryDerivacionesParams {
  page?: number;
  limit?: number;
  bandeja?: BandejaDerivaciones;
  estado?: EstadoDerivacion;
  departamentoId?: number;
  expedienteId?: string;
  search?: string;
}

export interface RechazarDerivacionPayload {
  observacion: string;
}

// =============================================================================
// ADMINISTRACIÓN: DEPARTAMENTOS, USUARIOS, ROLES Y CATÁLOGOS (SPRINT 4B)
// =============================================================================

export interface DepartamentoNodo {
  id: number;
  padreId: number | null;
  sigla: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  _count: {
    usuarios: number;
    expedientes: number;
  };
  hijos: DepartamentoNodo[];
}

export interface CreateDepartamentoPayload {
  sigla: string;
  nombre: string;
  padreId?: number | null;
  descripcion?: string;
}

export interface UpdateDepartamentoPayload {
  sigla?: string;
  nombre?: string;
  padreId?: number | null;
  descripcion?: string | null;
  activo?: boolean;
}

export interface UsuarioDepartamentoItem {
  id: number;
  sigla: string;
  nombre: string;
  esJefeArea: boolean;
}

export interface UsuarioResponse {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  correo: string;
  cargo: string | null;
  activo: boolean;
  ultimoAcceso: string | null;
  creadoEn: string;
  actualizadoEn: string;
  rol: {
    id: number;
    codigo: string;
    nombre: string;
  };
  departamentos: UsuarioDepartamentoItem[];
}

export interface QueryUsuariosParams {
  page?: number;
  limit?: number;
  search?: string;
  rolId?: number;
  departamentoId?: number;
  activo?: boolean;
}

export interface UsuarioDepartamentoInput {
  departamentoId: number;
  esJefeArea?: boolean;
}

export interface CreateUsuarioPayload {
  dni: string;
  nombres: string;
  apellidos: string;
  correo: string;
  password: string;
  rolId: number;
  cargo?: string;
  activo?: boolean;
  departamentos: UsuarioDepartamentoInput[];
}

export interface UpdateUsuarioPayload {
  dni?: string;
  nombres?: string;
  apellidos?: string;
  correo?: string;
  password?: string;
  rolId?: number;
  cargo?: string | null;
  activo?: boolean;
  departamentos?: UsuarioDepartamentoInput[];
}

export interface PermisoResponse {
  id: number;
  codigo: string;
  modulo: string;
  descripcion: string | null;
}

export interface RoleResponse {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  creadoEn: string;
  totalUsuarios: number;
  permisos: PermisoResponse[];
}

export interface UpdateRolePermisosPayload {
  permisoIds: number[];
}

export interface CreateTipoDocumentoPayload {
  codigo: string;
  nombre: string;
  requiereOcr?: boolean;
  activo?: boolean;
}

export interface UpdateTipoDocumentoPayload {
  codigo?: string;
  nombre?: string;
  requiereOcr?: boolean;
  activo?: boolean;
}

export interface UpdateAdministradoPayload {
  tipoPersona?: TipoPersona;
  tipoDocumento?: TipoDocumentoIdentidad;
  numeroDocumento?: string;
  nombreRazonSocial?: string;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
}

// =============================================================================
// AUDITORÍA Y MONITOR OCR BULLMQ (SPRINT 4B)
// =============================================================================

export interface QueryAuditoriaParams {
  page?: number;
  limit?: number;
  usuarioId?: string;
  departamentoId?: number;
  accion?: string;
  entidadTipo?: string;
  fechaDesde?: string;
  fechaHasta?: string;
}

export interface RedisHealthStatus {
  up: boolean;
  latencyMs: number;
}

export interface TikaHealthStatus {
  up: boolean;
  version: string | null;
  latencyMs: number;
}

export interface QueueStats {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  workerActive: boolean;
}

export interface OcrResumenResponse {
  salud: {
    redis: RedisHealthStatus;
    tika: TikaHealthStatus;
  };
  colaBullmq: QueueStats;
  documentosPorEstado: {
    PENDIENTE: number;
    PROCESANDO: number;
    INDEXADO: number;
    ERROR: number;
    NO_APLICA: number;
    total: number;
  };
  rendimiento: {
    totalCompletados: number;
    totalFallidos: number;
    duracionPromedioMs: number;
    tasaExitoPorcentaje: number;
  };
}

export interface ColaOcrItemResponse {
  id: string;
  jobIdBullmq: string | null;
  estado: EstadoColaIndexacion;
  intentos: number;
  maxIntentos: number;
  mensajeError: string | null;
  duracionMs: number | null;
  creadoEn: string;
  actualizadoEn: string;
  documento: {
    id: string;
    titulo: string;
    nombreOriginal: string;
    extension: string;
    versionActual: number;
    estadoIndexacion: EstadoIndexacion;
    expediente: {
      id: string;
      codigoExpediente: string;
      anio: number;
    };
  };
}

export interface QueryColaOcrParams {
  page?: number;
  limit?: number;
  estado?: EstadoColaIndexacion;
  documentoId?: string;
  expedienteId?: string;
  search?: string;
}

export interface ReprocesarFallidosResponse {
  totalReencolados: number;
  documentoIds: string[];
}
