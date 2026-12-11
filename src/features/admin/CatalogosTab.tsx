import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { catalogosKeys } from '@/features/expedientes/hooks';
import type {
  AdministradoResponse,
  TipoDocumentoIdentidad,
  TipoDocumentoResponse,
  TipoPersona,
} from '@/types/api.types';
import { adminApi } from './api';

type CatalogoSubTab = 'tipos' | 'administrados' | 'etiquetas';

const PRESET_TAG_COLORS = [
  '#1D4ED8',
  '#0F294A',
  '#0F766E',
  '#059669',
  '#D97706',
  '#DC2626',
  '#7C3AED',
  '#475569',
];

export function CatalogosTab() {
  const [subTab, setSubTab] = useState<CatalogoSubTab>('tipos');

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
        {(
          [
            { id: 'tipos', label: 'Tipos de Documento', icon: FileText },
            { id: 'administrados', label: 'Administrados', icon: Users },
            { id: 'etiquetas', label: 'Etiquetas', icon: Tag },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1D4ED8] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {subTab === 'tipos' && <TiposDocumentoPanel />}
      {subTab === 'administrados' && <AdministradosPanel />}
      {subTab === 'etiquetas' && <EtiquetasPanel />}
    </div>
  );
}

// =============================================================================
// SUB-PANEL 1: TIPOS DE DOCUMENTO
// =============================================================================

function TiposDocumentoPanel() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TipoDocumentoResponse | null>(null);

  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [requiereOcr, setRequiereOcr] = useState(true);
  const [activo, setActivo] = useState(true);

  const query = useQuery({
    queryKey: ['admin', 'tipos-documento'],
    queryFn: () => adminApi.listarTiposDocumento(),
  });

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      setCodigo(editing.codigo);
      setNombre(editing.nombre);
      setRequiereOcr(editing.requiereOcr);
      setActivo(editing.activo);
    } else {
      setCodigo('');
      setNombre('');
      setRequiereOcr(true);
      setActivo(true);
    }
  }, [modalOpen, editing]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return adminApi.actualizarTipoDocumento(editing.id, {
          codigo: codigo.trim().toUpperCase(),
          nombre: nombre.trim(),
          requiereOcr,
          activo,
        });
      }
      return adminApi.crearTipoDocumento({
        codigo: codigo.trim().toUpperCase(),
        nombre: nombre.trim(),
        requiereOcr,
        activo,
      });
    },
    onSuccess: () => {
      toast.success(editing ? 'Tipo de documento actualizado' : 'Tipo de documento creado');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'tipos-documento'] });
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.tiposDocumento });
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const quickToggleMutation = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: number;
      patch: { requiereOcr?: boolean; activo?: boolean };
    }) => adminApi.actualizarTipoDocumento(id, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'tipos-documento'] });
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.tiposDocumento });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h3 className="text-sm font-bold text-slate-900">Catálogo de Tipos de Documento</h3>
        <PermissionGate permission="departamentos.crear">
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo Tipo
          </button>
        </PermissionGate>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Código
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Nombre
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Requiere OCR
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Estado
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {(query.data ?? []).map((tipo) => (
                <tr key={tipo.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-bold text-[#1D4ED8]">{tipo.codigo}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{tipo.nombre}</td>
                  <td className="px-4 py-3">
                    <PermissionGate
                      permission="departamentos.editar"
                      fallback={
                        <Badge variant={tipo.requiereOcr ? 'blue' : 'slate'}>
                          {tipo.requiereOcr ? 'Sí' : 'No'}
                        </Badge>
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          quickToggleMutation.mutate({
                            id: tipo.id,
                            patch: { requiereOcr: !tipo.requiereOcr },
                          })
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors ${
                          tipo.requiereOcr
                            ? 'border-blue-200 bg-blue-50 text-[#1D4ED8]'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tipo.requiereOcr ? 'OCR Activo' : 'Sin OCR'}
                      </button>
                    </PermissionGate>
                  </td>
                  <td className="px-4 py-3">
                    <PermissionGate
                      permission="departamentos.editar"
                      fallback={
                        <Badge variant={tipo.activo ? 'emerald' : 'slate'}>
                          {tipo.activo ? 'Activo' : 'Inactivo'}
                        </Badge>
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          quickToggleMutation.mutate({
                            id: tipo.id,
                            patch: { activo: !tipo.activo },
                          })
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors ${
                          tipo.activo
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-500'
                        }`}
                      >
                        {tipo.activo ? 'Activo' : 'Inactivo'}
                      </button>
                    </PermissionGate>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <PermissionGate permission="departamentos.editar">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(tipo);
                          setModalOpen(true);
                        }}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#1D4ED8]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGate>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Editar Tipo de Documento' : 'Nuevo Tipo de Documento'}
        headerVariant={editing ? 'white' : 'navy'}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={codigo.trim().length < 2 || nombre.trim().length < 2 || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Código *</label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Ej. DEC"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Nombre *</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Decreto de Alcaldía"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-6">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={requiereOcr}
                onChange={(e) => setRequiereOcr(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
              />
              Requiere extracción OCR
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
              />
              Activo
            </label>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// =============================================================================
// SUB-PANEL 2: ADMINISTRADOS
// =============================================================================

function AdministradosPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdministradoResponse | null>(null);

  const [tipoPersona, setTipoPersona] = useState<TipoPersona>('NATURAL');
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumentoIdentidad>('DNI');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [nombreRazonSocial, setNombreRazonSocial] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [direccion, setDireccion] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      setTipoPersona(editing.tipoPersona);
      setTipoDocumento(editing.tipoDocumento);
      setNumeroDocumento(editing.numeroDocumento);
      setNombreRazonSocial(editing.nombreRazonSocial);
      setTelefono(editing.telefono ?? '');
      setCorreo(editing.correo ?? '');
      setDireccion(editing.direccion ?? '');
    } else {
      setTipoPersona('NATURAL');
      setTipoDocumento('DNI');
      setNumeroDocumento('');
      setNombreRazonSocial('');
      setTelefono('');
      setCorreo('');
      setDireccion('');
    }
  }, [modalOpen, editing]);

  const query = useQuery({
    queryKey: ['admin', 'administrados', page, debouncedSearch],
    queryFn: () =>
      adminApi.listarAdministrados({
        page,
        limit: 12,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
    placeholderData: (prev) => prev,
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return adminApi.actualizarAdministrado(editing.id, {
          tipoPersona,
          tipoDocumento,
          numeroDocumento: numeroDocumento.trim().toUpperCase(),
          nombreRazonSocial: nombreRazonSocial.trim(),
          telefono: telefono.trim() || null,
          correo: correo.trim().toLowerCase() || null,
          direccion: direccion.trim() || null,
        });
      }
      return adminApi.crearAdministrado({
        tipoPersona,
        tipoDocumento,
        numeroDocumento: numeroDocumento.trim().toUpperCase(),
        nombreRazonSocial: nombreRazonSocial.trim(),
        ...(telefono.trim() ? { telefono: telefono.trim() } : {}),
        ...(correo.trim() ? { correo: correo.trim().toLowerCase() } : {}),
        ...(direccion.trim() ? { direccion: direccion.trim() } : {}),
      });
    },
    onSuccess: () => {
      toast.success(editing ? 'Administrado actualizado' : 'Administrado registrado');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'administrados'] });
      void queryClient.invalidateQueries({ queryKey: ['administrados'] });
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <h3 className="text-sm font-bold text-slate-900">
          Registro de Administrados (Ciudadanos y Empresas)
        </h3>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar DNI, RUC o nombre..."
              className="w-56 rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800"
            />
          </div>

          <PermissionGate permission="expedientes.crear">
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Plus className="h-3.5 w-3.5" />
              Nuevo Administrado
            </button>
          </PermissionGate>
        </div>
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
        </div>
      ) : !query.data || query.data.items.length === 0 ? (
        <EmptyState
          className="border-0 py-10"
          title="Sin administrados encontrados"
          description="Registra ciudadanos, empresas o entidades solicitantes."
        />
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Documento
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Nombre / Razón Social
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Tipo Persona
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Contacto
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {query.data.items.map((adm) => (
                  <tr key={adm.id} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="font-bold text-slate-800">{adm.numeroDocumento}</span>
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {adm.tipoDocumento}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {adm.nombreRazonSocial}
                      {adm.direccion && (
                        <p className="text-[11px] font-normal text-slate-500">{adm.direccion}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant="slate">{adm.tipoPersona}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      <p>{adm.correo || '—'}</p>
                      <p className="text-[11px] text-slate-400">{adm.telefono || ''}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <PermissionGate permission="expedientes.editar">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(adm);
                            setModalOpen(true);
                          }}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#1D4ED8]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </PermissionGate>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={query.data.meta.page}
            totalPages={query.data.meta.totalPages}
            total={query.data.meta.total}
            limit={query.data.meta.limit}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Editar Administrado' : 'Registrar Administrado'}
        headerVariant={editing ? 'white' : 'navy'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={
                numeroDocumento.trim().length < 6 ||
                nombreRazonSocial.trim().length < 2 ||
                saveMutation.isPending
              }
              onClick={() => saveMutation.mutate()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tipo Persona</label>
              <select
                value={tipoPersona}
                onChange={(e) => {
                  const val = e.target.value as TipoPersona;
                  setTipoPersona(val);
                  if (val === 'NATURAL') setTipoDocumento('DNI');
                  if (val === 'JURIDICA' || val === 'ENTIDAD') setTipoDocumento('RUC');
                }}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                <option value="NATURAL">Natural</option>
                <option value="JURIDICA">Jurídica</option>
                <option value="ENTIDAD">Entidad</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Documento</label>
              <select
                value={tipoDocumento}
                onChange={(e) => setTipoDocumento(e.target.value as TipoDocumentoIdentidad)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                <option value="DNI">DNI</option>
                <option value="RUC">RUC</option>
                <option value="CE">CE</option>
                <option value="PASAPORTE">Pasaporte</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Número *</label>
              <input
                type="text"
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nombre Completo o Razón Social *
            </label>
            <input
              type="text"
              value={nombreRazonSocial}
              onChange={(e) => setNombreRazonSocial(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Teléfono</label>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Correo</label>
              <input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Dirección</label>
            <input
              type="text"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

// =============================================================================
// SUB-PANEL 3: ETIQUETAS
// =============================================================================

function EtiquetasPanel() {
  const queryClient = useQueryClient();
  const [nombre, setNombre] = useState('');
  const [colorHex, setColorHex] = useState('#1D4ED8');

  const query = useQuery({
    queryKey: ['admin', 'etiquetas'],
    queryFn: () => adminApi.listarEtiquetas(),
  });

  const createMutation = useMutation({
    mutationFn: () => adminApi.crearEtiqueta({ nombre: nombre.trim(), colorHex }),
    onSuccess: (created) => {
      toast.success(`Etiqueta "${created.nombre}" creada`);
      setNombre('');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'etiquetas'] });
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.etiquetas });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.eliminarEtiqueta(id),
    onSuccess: () => {
      toast.success('Etiqueta eliminada del catálogo');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'etiquetas'] });
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.etiquetas });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      <PermissionGate permission="expedientes.crear">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 lg:col-span-4">
          <h3 className="text-sm font-bold text-slate-900">Nueva Etiqueta Clasificadora</h3>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Nombre *</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Licencia de Edificación"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Color Identificador
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_TAG_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColorHex(hex)}
                  aria-label={`Color ${hex}`}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    colorHex === hex ? 'scale-110 border-slate-900' : 'border-white shadow-xs'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value.toUpperCase())}
                className="h-7 w-9 cursor-pointer rounded border border-slate-300"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="text-[11px] text-slate-500">Vista previa del chip:</p>
            <span
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
              style={{
                borderColor: `${colorHex}40`,
                backgroundColor: `${colorHex}15`,
                color: colorHex,
              }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colorHex }} />
              {nombre.trim() || 'Etiqueta de ejemplo'}
            </span>
          </div>

          <button
            type="button"
            disabled={nombre.trim().length < 2 || createMutation.isPending}
            onClick={() => createMutation.mutate()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
          >
            {createMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Crear Etiqueta
          </button>
        </div>
      </PermissionGate>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-8">
        <h3 className="text-sm font-bold text-slate-900">
          Etiquetas Disponibles ({query.data?.length ?? 0})
        </h3>

        {query.isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
          </div>
        ) : !query.data || query.data.length === 0 ? (
          <EmptyState
            className="border-0 py-10"
            title="Sin etiquetas registradas"
            description="Crea etiquetas para clasificar expedientes temáticamente."
          />
        ) : (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {query.data.map((etq) => (
              <div
                key={etq.id}
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: `${etq.colorHex}40`,
                  backgroundColor: `${etq.colorHex}12`,
                  color: etq.colorHex,
                }}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: etq.colorHex }} />
                <span>{etq.nombre}</span>
                <PermissionGate permission="expedientes.editar">
                  <button
                    type="button"
                    title="Eliminar etiqueta"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      if (window.confirm(`¿Eliminar la etiqueta "${etq.nombre}"?`)) {
                        deleteMutation.mutate(etq.id);
                      }
                    }}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-black/10"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </PermissionGate>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
