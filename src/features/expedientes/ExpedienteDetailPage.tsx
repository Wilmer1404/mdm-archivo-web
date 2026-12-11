import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Archive,
  ArrowRight,
  ChevronRight,
  Download,
  FilePlus2,
  History,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import {
  Badge,
  ConfidencialidadBadge,
  EstadoDerivacionBadge,
  EstadoExpedienteBadge,
  getDepartamentoVariant,
  getVinculoLabel,
} from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormatBadge } from '@/components/ui/FormatBadge';
import { OcrStatusBadge } from '@/components/ui/OcrStatusBadge';
import { useAuth } from '@/features/auth/AuthContext';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { documentosApi } from '@/features/documentos/api';
import { DocumentViewer } from '@/features/documentos/DocumentViewer';
import { UploadDocumentsModal } from '@/features/documentos/UploadDocumentsModal';
import { UploadVersionModal } from '@/features/documentos/UploadVersionModal';
import type { ExpedienteDocumentoItem, TipoVinculoDepartamento } from '@/types/api.types';
import { formatBytes, formatDate, formatDateTime } from '@/utils/format';
import { catalogosApi } from './api';
import { DerivarModal } from './DerivarModal';
import { EditExpedienteModal } from './EditExpedienteModal';
import {
  expedientesKeys,
  useAsignarDepartamentoMutation,
  useDepartamentos,
  useExpedienteDerivaciones,
  useExpedienteDetail,
  useRemoverDepartamentoMutation,
} from './hooks';

type DetailTab = 'documentos' | 'derivaciones' | 'versiones' | 'auditoria';

export function ExpedienteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();

  const [activeTab, setActiveTab] = useState<DetailTab>('documentos');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState<number | undefined>(undefined);

  // Modales
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [derivarModalOpen, setDerivarModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [versionTargetDoc, setVersionTargetDoc] = useState<ExpedienteDocumentoItem | null>(null);

  // Asignar departamento inline
  const [showAssignDept, setShowAssignDept] = useState(false);
  const [newDeptId, setNewDeptId] = useState<number | ''>('');
  const [newDeptVinculo, setNewDeptVinculo] = useState<TipoVinculoDepartamento>('COPIA');

  const { data: expediente, isLoading, isError, error, refetch } = useExpedienteDetail(id);
  const { data: allDepartamentos = [] } = useDepartamentos(showAssignDept);

  const { data: derivaciones = [], isLoading: derivacionesLoading } =
    useExpedienteDerivaciones(
      id,
      activeTab === 'derivaciones' && hasPermission('derivaciones.ver'),
    );

  const asignarDeptoMutation = useAsignarDepartamentoMutation(id ?? '');
  const removerDeptoMutation = useRemoverDepartamentoMutation(id ?? '');

  // Seleccionar documento inicial (desde ?doc= o el primero de la lista)
  useEffect(() => {
    if (!expediente) return;
    const requestedDocId = searchParams.get('doc');
    if (requestedDocId && expediente.documentos.some((d) => d.id === requestedDocId)) {
      setSelectedDocId(requestedDocId);
      setPreviewVersion(undefined);
      return;
    }

    setSelectedDocId((current) => {
      if (current && expediente.documentos.some((d) => d.id === current)) {
        return current;
      }
      return expediente.documentos[0]?.id ?? null;
    });
  }, [expediente, searchParams]);

  const selectedDoc = useMemo(
    () => expediente?.documentos.find((d) => d.id === selectedDocId) ?? null,
    [expediente, selectedDocId],
  );

  const versionesQuery = useQuery({
    queryKey: ['documento-versiones', selectedDoc?.id ?? ''],
    queryFn: () => documentosApi.listarVersiones(selectedDoc!.id),
    enabled: Boolean(selectedDoc?.id) && activeTab === 'versiones',
  });

  const canViewAuditoria = hasPermission('auditoria.ver');
  const auditoriaQuery = useQuery({
    queryKey: ['expediente-auditoria', id ?? ''],
    queryFn: () => catalogosApi.listarAuditoriaExpediente(50),
    enabled: Boolean(id) && activeTab === 'auditoria' && canViewAuditoria,
  });

  const expedienteAuditEvents = useMemo(() => {
    if (!auditoriaQuery.data || !expediente) return [];
    const docIds = new Set(expediente.documentos.map((d) => d.id));
    return auditoriaQuery.data.items.filter(
      (ev) =>
        ev.entidadId === expediente.id ||
        (ev.entidadId !== null && docIds.has(ev.entidadId)) ||
        (ev.detalleJson !== null &&
          typeof ev.detalleJson === 'object' &&
          ev.detalleJson['expedienteId'] === expediente.id),
    );
  }, [auditoriaQuery.data, expediente]);

  const deleteDocMutation = useMutation({
    mutationFn: (docId: string) => documentosApi.eliminar(docId),
    onSuccess: (_res, deletedId) => {
      toast.success('Documento eliminado correctamente');
      if (selectedDocId === deletedId) {
        setSelectedDocId(null);
        setPreviewVersion(undefined);
      }
      if (id) {
        void queryClient.invalidateQueries({ queryKey: expedientesKeys.detail(id) });
      }
      void queryClient.invalidateQueries({ queryKey: expedientesKeys.all });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  async function handleQuickDownload(doc: ExpedienteDocumentoItem) {
    try {
      const res = await documentosApi.generarUrlSegura(doc.id, 'descargar');
      const link = document.createElement('a');
      link.href = res.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = res.nombreOriginal;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Descargando ${res.nombreOriginal}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function handleDeleteDoc(doc: ExpedienteDocumentoItem) {
    const confirmed = window.confirm(
      `¿Confirmas eliminar el documento "${doc.titulo}"? El registro será retirado del expediente conservando trazabilidad auditable.`,
    );
    if (!confirmed) return;
    deleteDocMutation.mutate(doc.id);
  }

  async function handleAssignDept() {
    if (newDeptId === '') return;
    try {
      await asignarDeptoMutation.mutateAsync({
        departamentoId: Number(newDeptId),
        tipoVinculo: newDeptVinculo,
        puedeEditar: newDeptVinculo === 'PROPIETARIO' || newDeptVinculo === 'ASIGNADO',
      });
      toast.success('Departamento vinculado al expediente');
      setNewDeptId('');
      setShowAssignDept(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleRemoveDept(departamentoId: number, nombre: string) {
    const confirmed = window.confirm(
      `¿Retirar el acceso del departamento "${nombre}" sobre este expediente?`,
    );
    if (!confirmed) return;
    try {
      await removerDeptoMutation.mutateAsync(departamentoId);
      toast.success(`Acceso retirado de ${nombre}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const availableDeptsToAssign = useMemo(() => {
    if (!expediente) return [];
    const linked = new Set(expediente.departamentos.map((d) => d.id));
    return allDepartamentos.filter((d) => d.activo && !linked.has(d.id));
  }, [allDepartamentos, expediente]);

  const hasProcessingOcr = useMemo(
    () =>
      expediente?.documentos.some(
        (d) => d.estadoIndexacion === 'PENDIENTE' || d.estadoIndexacion === 'PROCESANDO',
      ) ?? false,
    [expediente],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
        <p className="text-xs font-medium text-slate-500">Cargando detalle del expediente...</p>
      </div>
    );
  }

  if (isError || !expediente) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 p-10 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="mt-2 text-sm font-semibold text-rose-800">
            No se pudo cargar el expediente
          </p>
          <p className="mt-1 text-xs text-rose-600">
            {error ? getErrorMessage(error) : 'Expediente no encontrado.'}
          </p>
          <div className="mt-4 flex gap-2">
            <Link
              to="/expedientes"
              className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Volver a Expedientes
            </Link>
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const propietariosCount = expediente.departamentos.filter(
    (d) => d.tipoVinculo === 'PROPIETARIO',
  ).length;

  return (
    <div className="mx-auto max-w-[1480px] space-y-4">
      {/* Breadcrumb */}
      <nav aria-label="Ruta de navegación" className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link to="/expedientes" className="font-medium hover:text-[#1D4ED8] transition-colors">
          Expedientes
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">{expediente.codigoExpediente}</span>
      </nav>

      {/* Tarjeta superior de resumen del expediente */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#1D4ED8]">
                {expediente.codigoExpediente}
              </span>
              <EstadoExpedienteBadge estado={expediente.estado} />
              <ConfidencialidadBadge nivel={expediente.nivelConfidencialidad} />
              <Badge variant="slate">{expediente.anio}</Badge>
              {expediente.lote && (
                <Badge variant="slate">
                  <Archive className="h-3 w-3" />
                  {expediente.lote.codigoLote}
                </Badge>
              )}
            </div>

            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-snug">
              {expediente.asunto}
            </h1>

            {(expediente.descripcion || expediente.administrado) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                {expediente.administrado && (
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    {expediente.administrado.nombreRazonSocial} (
                    {expediente.administrado.tipoDocumento}{' '}
                    {expediente.administrado.numeroDocumento})
                  </span>
                )}
                {expediente.descripcion && (
                  <span className="line-clamp-1">{expediente.descripcion}</span>
                )}
              </div>
            )}
          </div>

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PermissionGate permission="documentos.subir">
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1E40AF] transition-colors"
              >
                <FilePlus2 className="h-4 w-4" />+ Subir Documentos
              </button>
            </PermissionGate>

            <PermissionGate permission="derivaciones.enviar">
              <button
                type="button"
                onClick={() => setDerivarModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Send className="h-3.5 w-3.5 text-slate-500" />
                Derivar a Área
              </button>
            </PermissionGate>

            <PermissionGate permission="expedientes.editar">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Pencil className="h-3.5 w-3.5 text-slate-500" />
                Editar
              </button>
            </PermissionGate>
          </div>
        </div>

        {/* Acceso simultáneo de departamentos */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-medium text-slate-500">Acceso simultáneo:</span>

          {expediente.departamentos.map((dept) => {
            const canRemove =
              hasPermission('expedientes.editar') &&
              !(dept.tipoVinculo === 'PROPIETARIO' && propietariosCount <= 1);
            return (
              <Badge key={dept.id} variant={getDepartamentoVariant(dept.id)}>
                {dept.nombre} ({getVinculoLabel(dept.tipoVinculo)})
                {canRemove && (
                  <button
                    type="button"
                    disabled={removerDeptoMutation.isPending}
                    onClick={() => void handleRemoveDept(dept.id, dept.nombre)}
                    aria-label={`Retirar ${dept.nombre}`}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-black/10"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </Badge>
            );
          })}

          <PermissionGate permission="expedientes.editar">
            {!showAssignDept ? (
              <button
                type="button"
                onClick={() => setShowAssignDept(true)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <Plus className="h-3 w-3" />
                Asignar área
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={newDeptId}
                  onChange={(e) =>
                    setNewDeptId(e.target.value ? Number(e.target.value) : '')
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                >
                  <option value="">Seleccionar área...</option>
                  {availableDeptsToAssign.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.sigla} — {d.nombre}
                    </option>
                  ))}
                </select>
                <select
                  value={newDeptVinculo}
                  onChange={(e) =>
                    setNewDeptVinculo(e.target.value as TipoVinculoDepartamento)
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                >
                  <option value="ASIGNADO">Asignado (Edición)</option>
                  <option value="COPIA">Copia</option>
                  <option value="CONSULTA">Consulta</option>
                  <option value="PROPIETARIO">Propietario</option>
                </select>
                <button
                  type="button"
                  disabled={newDeptId === '' || asignarDeptoMutation.isPending}
                  onClick={() => void handleAssignDept()}
                  className="rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setShowAssignDept(false)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            )}
          </PermissionGate>
        </div>
      </section>

      {/* Área principal dividida (40% izquierda / 60% derecha) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Panel Izquierdo (40% -> 5 cols) */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-2xs lg:col-span-5">
          {/* Pestañas */}
          <div className="flex overflow-x-auto border-b border-slate-200 px-3">
            {(
              [
                { id: 'documentos', label: `Documentos (${expediente.totalDocumentos})` },
                {
                  id: 'derivaciones',
                  label: `Historial de Derivaciones`,
                },
                { id: 'versiones', label: 'Versiones' },
                { id: 'auditoria', label: 'Auditoría' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#1D4ED8] text-[#1D4ED8]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Contenido de la pestaña */}
          <div className="p-4">
            {activeTab === 'documentos' && (
              <div className="space-y-3">
                {hasProcessingOcr && (
                  <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-600" />
                    <span>
                      Hay documentos en procesamiento OCR. Actualizando estado automáticamente
                      cada 4 s...
                    </span>
                  </div>
                )}

                {expediente.documentos.length === 0 ? (
                  <EmptyState
                    className="border-0 py-10"
                    title="Sin documentos adjuntos"
                    description="Este expediente aún no tiene archivos cargados. Sube documentos PDF, Office o imágenes escaneadas."
                    action={
                      <PermissionGate permission="documentos.subir">
                        <button
                          type="button"
                          onClick={() => setUploadModalOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" />+ Subir Documentos
                        </button>
                      </PermissionGate>
                    }
                  />
                ) : (
                  <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-0.5">
                    {expediente.documentos.map((doc) => {
                      const isSelected = doc.id === selectedDocId;
                      return (
                        <div
                          key={doc.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setSelectedDocId(doc.id);
                            setPreviewVersion(undefined);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedDocId(doc.id);
                              setPreviewVersion(undefined);
                            }
                          }}
                          className={`group rounded-xl border p-3.5 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/25 ring-1 ring-blue-600/20'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <FormatBadge extension={doc.extension} size="xs" />
                              <p
                                className="truncate text-xs font-semibold text-slate-900"
                                title={doc.titulo}
                              >
                                {doc.titulo}
                              </p>
                            </div>
                            <OcrStatusBadge estado={doc.estadoIndexacion} compact />
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <div className="flex items-center gap-1.5 truncate">
                              <span>{formatBytes(doc.tamanoBytes)}</span>
                              <span>&bull;</span>
                              <span>{formatDate(doc.fechaEmision ?? doc.creadoEn)}</span>
                              {doc.accesoRestringido && (
                                <span
                                  title="Documento con visibilidad granular restringida"
                                  className="inline-flex items-center text-amber-600"
                                >
                                  <Lock className="h-3 w-3" />
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                v{doc.versionActual}
                              </span>

                              <PermissionGate permission="documentos.subir">
                                <button
                                  type="button"
                                  title="Subir nueva versión"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setVersionTargetDoc(doc);
                                  }}
                                  className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-[#1D4ED8]"
                                >
                                  <Upload className="h-3.5 w-3.5" />
                                </button>
                              </PermissionGate>

                              <PermissionGate permission="documentos.descargar">
                                <button
                                  type="button"
                                  title="Descargar seguro"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleQuickDownload(doc);
                                  }}
                                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                              </PermissionGate>

                              <PermissionGate permission="documentos.eliminar">
                                <button
                                  type="button"
                                  title="Eliminar documento"
                                  disabled={deleteDocMutation.isPending}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteDoc(doc);
                                  }}
                                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </PermissionGate>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'derivaciones' && (
              <div className="space-y-3">
                {!hasPermission('derivaciones.ver') ? (
                  <EmptyState
                    className="border-0 py-10"
                    title="Acceso restringido"
                    description="No cuentas con permiso para consultar el historial de derivaciones."
                  />
                ) : derivacionesLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
                  </div>
                ) : derivaciones.length === 0 ? (
                  <EmptyState
                    className="border-0 py-10"
                    title="Sin derivaciones registradas"
                    description="Este expediente aún no ha sido derivado entre departamentos."
                  />
                ) : (
                  <div className="space-y-3 max-h-[560px] overflow-y-auto pr-0.5">
                    {derivaciones.map((der) => (
                      <div
                        key={der.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-800">
                            <span>{der.departamentoOrigen.sigla}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            <span className="text-[#1D4ED8]">
                              {der.departamentoDestino.sigla}
                            </span>
                          </div>
                          <EstadoDerivacionBadge estado={der.estado} />
                        </div>

                        <p className="text-[11px] text-slate-500">
                          De <strong>{der.departamentoOrigen.nombre}</strong> a{' '}
                          <strong>{der.departamentoDestino.nombre}</strong>
                        </p>

                        {der.observacion && (
                          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                            {der.observacion}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
                          <span>
                            Enviado por {der.usuarioEnvia.nombres} {der.usuarioEnvia.apellidos}
                          </span>
                          <span>{formatDateTime(der.fechaEnvio)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'versiones' && (
              <div className="space-y-3">
                {!selectedDoc ? (
                  <EmptyState
                    className="border-0 py-10"
                    icon={<History className="h-6 w-6" />}
                    title="Selecciona un documento"
                    description="Elige un documento del expediente para consultar su historial inmutable de versiones."
                  />
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {selectedDoc.titulo}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Versión actual: v{selectedDoc.versionActual}
                        </p>
                      </div>
                      <PermissionGate permission="documentos.subir">
                        <button
                          type="button"
                          onClick={() => setVersionTargetDoc(selectedDoc)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                        >
                          <Upload className="h-3.5 w-3.5" />+ Nueva Versión
                        </button>
                      </PermissionGate>
                    </div>

                    {versionesQuery.isLoading ? (
                      <div className="flex justify-center py-10">
                        <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
                      </div>
                    ) : !versionesQuery.data || versionesQuery.data.length === 0 ? (
                      <EmptyState
                        className="border-0 py-8"
                        title="Sin historial de versiones"
                        description="Este documento solo cuenta con su versión inicial."
                      />
                    ) : (
                      <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-0.5">
                        {versionesQuery.data.map((ver) => {
                          const viewingThis =
                            previewVersion === ver.numeroVersion ||
                            (previewVersion === undefined &&
                              ver.numeroVersion === selectedDoc.versionActual);
                          return (
                            <div
                              key={ver.id}
                              className={`rounded-xl border p-3.5 space-y-1.5 ${
                                viewingThis
                                  ? 'border-blue-500 bg-blue-50/30'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                                  <Badge variant="blue">v{ver.numeroVersion}</Badge>
                                  {ver.numeroVersion === selectedDoc.versionActual && (
                                    <span className="text-[11px] font-medium text-emerald-700">
                                      Vigente
                                    </span>
                                  )}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewVersion(
                                      ver.numeroVersion === selectedDoc.versionActual
                                        ? undefined
                                        : ver.numeroVersion,
                                    )
                                  }
                                  className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                                >
                                  {viewingThis ? 'En visor' : 'Ver en visor'}
                                </button>
                              </div>

                              {ver.motivoCambio && (
                                <p className="text-xs text-slate-700">{ver.motivoCambio}</p>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
                                <span>
                                  {ver.subidoPor.nombres} {ver.subidoPor.apellidos} ·{' '}
                                  {formatBytes(ver.tamanoBytes)}
                                </span>
                                <span>{formatDateTime(ver.creadoEn)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === 'auditoria' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
                    Resumen de Trazabilidad
                  </div>
                  <dl className="grid grid-cols-1 gap-1.5 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Registrado por:</dt>
                      <dd className="font-medium text-slate-800">
                        {expediente.registradoPor.nombres} {expediente.registradoPor.apellidos}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Fecha de registro:</dt>
                      <dd className="font-medium text-slate-800">
                        {formatDateTime(expediente.creadoEn)}
                      </dd>
                    </div>
                    {expediente.actualizadoPor && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Última modificación:</dt>
                        <dd className="font-medium text-slate-800">
                          {expediente.actualizadoPor.nombres} {expediente.actualizadoPor.apellidos}{' '}
                          ({formatDateTime(expediente.actualizadoEn)})
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Folios físicos:</dt>
                      <dd className="font-medium text-slate-800">{expediente.foliosTotales}</dd>
                    </div>
                  </dl>
                </div>

                {canViewAuditoria ? (
                  auditoriaQuery.isLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
                    </div>
                  ) : expedienteAuditEvents.length === 0 ? (
                    <p className="text-center text-xs text-slate-500 py-4">
                      Sin eventos recientes adicionales para este expediente.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[380px] overflow-y-auto pr-0.5">
                      {expedienteAuditEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800">{ev.accion}</span>
                            <span className="text-[11px] text-slate-400">
                              {formatDateTime(ev.creadoEn)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {ev.usuario
                              ? `${ev.usuario.nombres} ${ev.usuario.apellidos}`
                              : 'Sistema'}{' '}
                            {ev.departamento ? `· ${ev.departamento.sigla}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <p className="text-xs text-slate-500">
                    La bitácora detallada de auditoría está disponible para perfiles autorizados en
                    el módulo de Auditoría.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Panel Derecho: Visor Documental Embebido (60% -> 7 cols) */}
        <section className="lg:col-span-7">
          <DocumentViewer
            documento={selectedDoc}
            expedienteId={expediente.id}
            version={previewVersion}
          />
        </section>
      </div>

      {/* Modales operativos */}
      <UploadDocumentsModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        expedienteId={expediente.id}
        codigoExpediente={expediente.codigoExpediente}
      />

      <DerivarModal
        open={derivarModalOpen}
        onClose={() => setDerivarModalOpen(false)}
        expediente={{
          id: expediente.id,
          codigoExpediente: expediente.codigoExpediente,
          asunto: expediente.asunto,
        }}
      />

      <EditExpedienteModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        expediente={expediente}
      />

      <UploadVersionModal
        open={versionTargetDoc !== null}
        onClose={() => setVersionTargetDoc(null)}
        expedienteId={expediente.id}
        documento={
          versionTargetDoc
            ? {
                id: versionTargetDoc.id,
                titulo: versionTargetDoc.titulo,
                versionActual: versionTargetDoc.versionActual,
              }
            : null
        }
      />
    </div>
  );
}
