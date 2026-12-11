import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  FolderPlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Tag,
  UserPlus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import { getVinculoLabel } from '@/components/ui/Badge';
import { useAuth } from '@/features/auth/AuthContext';
import type {
  AdministradoResponse,
  CreateExpedientePayload,
  ExpedienteDepartamentoInput,
  ExpedienteListItem,
  NivelConfidencialidad,
  PrioridadExpediente,
  TipoDocumentoIdentidad,
  TipoPersona,
  TipoVinculoDepartamento,
} from '@/types/api.types';
import {
  useAdministradosSearch,
  useCreateAdministradoMutation,
  useCreateEtiquetaMutation,
  useCreateExpedienteMutation,
  useDepartamentos,
  useEtiquetas,
  useLotesCatalogo,
} from './hooks';

const currentYear = new Date().getFullYear();
const ANIO_OPTIONS = Array.from({ length: 8 }, (_, idx) => currentYear + 1 - idx);

const createExpedienteSchema = z.object({
  codigoExpediente: z
    .string()
    .trim()
    .refine((v) => v === '' || (v.length >= 3 && v.length <= 50), {
      message: 'El código debe tener entre 3 y 50 caracteres o dejarse vacío para autogenerar',
    }),
  anio: z.number().int().min(1950).max(2100),
  asunto: z
    .string()
    .trim()
    .min(3, 'El asunto debe tener al menos 3 caracteres')
    .max(500, 'Máximo 500 caracteres'),
  descripcion: z.string().trim().max(5000, 'Máximo 5000 caracteres'),
  prioridad: z.enum(['BAJA', 'NORMAL', 'ALTA', 'URGENTE']),
  nivelConfidencialidad: z.enum(['PUBLICO', 'INTERNO', 'RESERVADO', 'CONFIDENCIAL']),
  loteId: z.string(),
  foliosTotales: z.number().int().min(0),
});

type CreateExpedienteForm = z.infer<typeof createExpedienteSchema>;

interface NewExpedienteModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (expediente: ExpedienteListItem) => void;
}

export function NewExpedienteModal({ open, onClose, onCreated }: NewExpedienteModalProps) {
  const { user } = useAuth();
  const { data: departamentos = [] } = useDepartamentos(open);
  const { data: etiquetas = [] } = useEtiquetas(open);
  const { data: lotesData } = useLotesCatalogo(open);
  const lotes = lotesData?.items ?? [];

  const createExpediente = useCreateExpedienteMutation();
  const createAdministrado = useCreateAdministradoMutation();
  const createEtiqueta = useCreateEtiquetaMutation();

  // Buscador de administrado + creación rápida inline
  const [adminSearch, setAdminSearch] = useState('');
  const [debouncedAdminSearch, setDebouncedAdminSearch] = useState('');
  const [showAdminDropdown, setShowAdminDropdown] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<AdministradoResponse | null>(null);
  const [showNewAdminForm, setShowNewAdminForm] = useState(false);

  // Campos de nuevo administrado inline
  const [newAdminTipoPersona, setNewAdminTipoPersona] = useState<TipoPersona>('NATURAL');
  const [newAdminTipoDoc, setNewAdminTipoDoc] = useState<TipoDocumentoIdentidad>('DNI');
  const [newAdminNumero, setNewAdminNumero] = useState('');
  const [newAdminNombre, setNewAdminNombre] = useState('');
  const [newAdminTelefono, setNewAdminTelefono] = useState('');
  const [newAdminCorreo, setNewAdminCorreo] = useState('');

  // Departamentos iniciales
  const [deptItems, setDeptItems] = useState<ExpedienteDepartamentoInput[]>([]);
  const [showAddDept, setShowAddDept] = useState(false);
  const [deptToAddId, setDeptToAddId] = useState<number | ''>('');
  const [deptToAddVinculo, setDeptToAddVinculo] = useState<TipoVinculoDepartamento>('COPIA');

  // Etiquetas seleccionadas + creación rápida
  const [selectedEtiquetas, setSelectedEtiquetas] = useState<number[]>([]);
  const [newTagInput, setNewTagInput] = useState('');

  const { data: adminResult, isFetching: isSearchingAdmin } = useAdministradosSearch(
    debouncedAdminSearch,
    open && showAdminDropdown,
  );
  const adminList = adminResult?.items ?? [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateExpedienteForm>({
    resolver: zodResolver(createExpedienteSchema),
    defaultValues: {
      codigoExpediente: '',
      anio: currentYear,
      asunto: '',
      descripcion: '',
      prioridad: 'NORMAL',
      nivelConfidencialidad: 'INTERNO',
      loteId: '',
      foliosTotales: 0,
    },
  });

  const codigoWatch = watch('codigoExpediente');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedAdminSearch(adminSearch.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [adminSearch]);

  useEffect(() => {
    if (!open) return;

    reset({
      codigoExpediente: '',
      anio: currentYear,
      asunto: '',
      descripcion: '',
      prioridad: 'NORMAL',
      nivelConfidencialidad: 'INTERNO',
      loteId: '',
      foliosTotales: 0,
    });
    setSelectedAdmin(null);
    setAdminSearch('');
    setShowAdminDropdown(false);
    setShowNewAdminForm(false);
    setSelectedEtiquetas([]);
    setNewTagInput('');
    setShowAddDept(false);
    setDeptToAddId('');

    const defaultDept = user?.departamentos[0];
    if (defaultDept) {
      setDeptItems([
        {
          departamentoId: defaultDept.id,
          tipoVinculo: 'PROPIETARIO',
          puedeEditar: true,
        },
      ]);
    } else {
      setDeptItems([]);
    }
  }, [open, reset, user]);

  const deptById = useMemo(
    () => new Map(departamentos.map((d) => [d.id, d])),
    [departamentos],
  );

  const availableDeptsToAdd = useMemo(() => {
    const usedIds = new Set(deptItems.map((d) => d.departamentoId));
    return departamentos.filter((d) => d.activo && !usedIds.has(d.id));
  }, [departamentos, deptItems]);

  function handleAddDept() {
    if (deptToAddId === '') return;
    const numericId = Number(deptToAddId);
    if (deptItems.some((d) => d.departamentoId === numericId)) return;

    const vinculo: TipoVinculoDepartamento =
      deptItems.length === 0 ? 'PROPIETARIO' : deptToAddVinculo;
    setDeptItems((prev) => [
      ...prev,
      {
        departamentoId: numericId,
        tipoVinculo: vinculo,
        puedeEditar: vinculo === 'PROPIETARIO' || vinculo === 'ASIGNADO',
      },
    ]);
    setDeptToAddId('');
    setShowAddDept(false);
  }

  function handleRemoveDept(departamentoId: number) {
    setDeptItems((prev) => prev.filter((item) => item.departamentoId !== departamentoId));
  }

  function toggleEtiqueta(id: number) {
    setSelectedEtiquetas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleCreateQuickTag() {
    const trimmed = newTagInput.trim();
    if (trimmed.length < 2) {
      toast.error('El nombre de la etiqueta debe tener al menos 2 caracteres.');
      return;
    }
    try {
      const created = await createEtiqueta.mutateAsync({ nombre: trimmed });
      setSelectedEtiquetas((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
      setNewTagInput('');
      toast.success(`Etiqueta "${created.nombre}" agregada`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function handleCreateQuickAdmin() {
    const numero = newAdminNumero.trim().toUpperCase();
    const nombre = newAdminNombre.trim();
    if (numero.length < 6) {
      toast.error('El número de documento debe tener al menos 6 caracteres.');
      return;
    }
    if (nombre.length < 2) {
      toast.error('Ingresa el nombre completo o razón social del administrado.');
      return;
    }

    try {
      const created = await createAdministrado.mutateAsync({
        tipoPersona: newAdminTipoPersona,
        tipoDocumento: newAdminTipoDoc,
        numeroDocumento: numero,
        nombreRazonSocial: nombre,
        ...(newAdminTelefono.trim() ? { telefono: newAdminTelefono.trim() } : {}),
        ...(newAdminCorreo.trim() ? { correo: newAdminCorreo.trim() } : {}),
      });
      setSelectedAdmin(created);
      setAdminSearch(`${created.numeroDocumento} - ${created.nombreRazonSocial}`);
      setShowNewAdminForm(false);
      setShowAdminDropdown(false);
      setNewAdminNumero('');
      setNewAdminNombre('');
      setNewAdminTelefono('');
      setNewAdminCorreo('');
      toast.success('Administrado registrado y seleccionado');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function onSubmit(values: CreateExpedienteForm) {
    const payload: CreateExpedientePayload = {
      anio: values.anio,
      asunto: values.asunto,
      prioridad: values.prioridad as PrioridadExpediente,
      nivelConfidencialidad: values.nivelConfidencialidad as NivelConfidencialidad,
      foliosTotales: values.foliosTotales,
      ...(values.codigoExpediente.trim().length > 0
        ? { codigoExpediente: values.codigoExpediente.trim().toUpperCase() }
        : {}),
      ...(values.descripcion.trim().length > 0
        ? { descripcion: values.descripcion.trim() }
        : {}),
      ...(selectedAdmin ? { administradoId: selectedAdmin.id } : {}),
      ...(values.loteId ? { loteId: values.loteId } : {}),
      ...(deptItems.length > 0 ? { departamentos: deptItems } : {}),
      ...(selectedEtiquetas.length > 0 ? { etiquetasIds: selectedEtiquetas } : {}),
    };

    try {
      const created = await createExpediente.mutateAsync(payload);
      toast.success(`Expediente ${created.codigoExpediente} registrado correctamente`);
      onCreated?.(created);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar Nuevo Expediente"
      headerVariant="navy"
      icon={<FolderPlus className="h-5 w-5 text-blue-300" />}
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="new-expediente-form"
            disabled={createExpediente.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {createExpediente.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Guardar Expediente
          </button>
        </>
      }
    >
      <form
        id="new-expediente-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        {/* Fila 1: Código + Año */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="codigoExpediente"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Código de Expediente
            </label>
            <div className="flex gap-2">
              <input
                id="codigoExpediente"
                type="text"
                placeholder="Vacío = autogenerado MDM"
                {...register('codigoExpediente')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => {
                  setValue('codigoExpediente', '');
                  toast.info('El servidor autogenerará el código correlativo único al guardar.');
                }}
                title="Dejar vacío para autogeneración correlativa del servidor"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
                Autogenerar
              </button>
            </div>
            {codigoWatch === '' && !errors.codigoExpediente && (
              <p className="mt-1 text-[11px] text-slate-500">
                Se generará automáticamente como EXP-{watch('anio')}-XXXXXX-MDM.
              </p>
            )}
            {errors.codigoExpediente && (
              <p className="mt-1 text-xs text-rose-600">{errors.codigoExpediente.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="anio"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Año Documental
            </label>
            <select
              id="anio"
              {...register('anio', { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {ANIO_OPTIONS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Asunto */}
        <div>
          <label htmlFor="asunto" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Asunto <span className="text-rose-500">*</span>
          </label>
          <input
            id="asunto"
            type="text"
            placeholder="Ej. Solicitud de Conformidad de Obra y Recepción Técnica"
            {...register('asunto')}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              errors.asunto
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                : 'border-slate-300 focus:border-[#1D4ED8] focus:ring-blue-100'
            }`}
          />
          {errors.asunto && (
            <p className="mt-1 text-xs text-rose-600">{errors.asunto.message}</p>
          )}
        </div>

        {/* Descripción */}
        <div>
          <label
            htmlFor="descripcion"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Descripción / Observaciones
          </label>
          <textarea
            id="descripcion"
            rows={2}
            placeholder="Detalle breve del trámite administrativo o folios adjuntos..."
            {...register('descripcion')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* Administrado (Buscador + Creación Rápida Inline) */}
        <div className="relative">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Administrado (Ciudadano o Empresa)
            </label>
            <button
              type="button"
              onClick={() => setShowNewAdminForm((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {showNewAdminForm ? 'Cerrar formulario' : '+ Nuevo Administrado'}
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={adminSearch}
              onFocus={() => setShowAdminDropdown(true)}
              onChange={(e) => {
                setAdminSearch(e.target.value);
                setSelectedAdmin(null);
                setShowAdminDropdown(true);
              }}
              placeholder="Buscar por DNI, RUC o Razón Social..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {(selectedAdmin || adminSearch) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedAdmin(null);
                  setAdminSearch('');
                  setShowAdminDropdown(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Limpiar administrado"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {showAdminDropdown && !showNewAdminForm && (
            <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              {isSearchingAdmin ? (
                <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Buscando administrados...
                </div>
              ) : adminList.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-slate-500">
                  No se encontraron resultados. Puedes registrarlo con{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminDropdown(false);
                      setShowNewAdminForm(true);
                    }}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    + Nuevo Administrado
                  </button>
                  .
                </div>
              ) : (
                adminList.map((adm) => (
                  <button
                    key={adm.id}
                    type="button"
                    onClick={() => {
                      setSelectedAdmin(adm);
                      setAdminSearch(`${adm.numeroDocumento} - ${adm.nombreRazonSocial}`);
                      setShowAdminDropdown(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-blue-50 transition-colors"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{adm.nombreRazonSocial}</p>
                      <p className="text-[11px] text-slate-500">
                        {adm.tipoDocumento}: {adm.numeroDocumento}
                      </p>
                    </div>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {adm.tipoPersona}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}

          {showNewAdminForm && (
            <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50/50 p-3.5 space-y-3">
              <p className="text-xs font-semibold text-[#0F294A]">
                Registro rápido de Administrado
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <select
                  value={newAdminTipoPersona}
                  onChange={(e) => {
                    const val = e.target.value as TipoPersona;
                    setNewAdminTipoPersona(val);
                    if (val === 'JURIDICA' || val === 'ENTIDAD') setNewAdminTipoDoc('RUC');
                    if (val === 'NATURAL') setNewAdminTipoDoc('DNI');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  <option value="NATURAL">Persona Natural</option>
                  <option value="JURIDICA">Persona Jurídica</option>
                  <option value="ENTIDAD">Entidad Pública</option>
                </select>

                <select
                  value={newAdminTipoDoc}
                  onChange={(e) => setNewAdminTipoDoc(e.target.value as TipoDocumentoIdentidad)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  <option value="DNI">DNI</option>
                  <option value="RUC">RUC</option>
                  <option value="CE">Carnet Ext.</option>
                  <option value="PASAPORTE">Pasaporte</option>
                </select>

                <input
                  type="text"
                  value={newAdminNumero}
                  onChange={(e) => setNewAdminNumero(e.target.value)}
                  placeholder="N° documento"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>

              <input
                type="text"
                value={newAdminNombre}
                onChange={(e) => setNewAdminNombre(e.target.value)}
                placeholder="Nombre completo o Razón Social *"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={newAdminTelefono}
                  onChange={(e) => setNewAdminTelefono(e.target.value)}
                  placeholder="Teléfono (opcional)"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
                <input
                  type="email"
                  value={newAdminCorreo}
                  onChange={(e) => setNewAdminCorreo(e.target.value)}
                  placeholder="Correo electrónico (opcional)"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewAdminForm(false)}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={createAdministrado.isPending}
                  onClick={() => void handleCreateQuickAdmin()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#1D4ED8] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
                >
                  {createAdministrado.isPending && <Loader2 className="h-3 w-3 animate-spin" />}
                  Guardar Administrado
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Departamentos con Acceso Inicial */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Departamentos con Acceso Inicial
          </label>
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            {deptItems.map((item) => {
              const info =
                deptById.get(item.departamentoId) ??
                user?.departamentos.find((d) => d.id === item.departamentoId);
              return (
                <span
                  key={item.departamentoId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800"
                >
                  {info ? info.nombre : `Área #${item.departamentoId}`} (
                  {getVinculoLabel(item.tipoVinculo)})
                  <button
                    type="button"
                    onClick={() => handleRemoveDept(item.departamentoId)}
                    className="rounded-full p-0.5 hover:bg-blue-100"
                    aria-label="Quitar departamento"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}

            {!showAddDept && availableDeptsToAdd.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAddDept(true)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Plus className="h-3 w-3" />
                Agregar área
              </button>
            )}
          </div>

          {showAddDept && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select
                value={deptToAddId}
                onChange={(e) =>
                  setDeptToAddId(e.target.value ? Number(e.target.value) : '')
                }
                className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="">Seleccionar departamento...</option>
                {availableDeptsToAdd.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.sigla} — {dept.nombre}
                  </option>
                ))}
              </select>

              <select
                value={deptToAddVinculo}
                onChange={(e) =>
                  setDeptToAddVinculo(e.target.value as TipoVinculoDepartamento)
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="PROPIETARIO">Propietario</option>
                <option value="ASIGNADO">Asignado (Edición)</option>
                <option value="COPIA">Copia Informativa</option>
                <option value="CONSULTA">Solo Consulta</option>
              </select>

              <button
                type="button"
                onClick={handleAddDept}
                disabled={deptToAddId === ''}
                className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
              >
                Añadir
              </button>
              <button
                type="button"
                onClick={() => setShowAddDept(false)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {/* Prioridad y Confidencialidad */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prioridad"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Prioridad
            </label>
            <select
              id="prioridad"
              {...register('prioridad')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="BAJA">Baja</option>
              <option value="NORMAL">Normal</option>
              <option value="ALTA">Alta</option>
              <option value="URGENTE">Urgente</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="nivelConfidencialidad"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Confidencialidad
            </label>
            <select
              id="nivelConfidencialidad"
              {...register('nivelConfidencialidad')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="PUBLICO">Público</option>
              <option value="INTERNO">Interno</option>
              <option value="RESERVADO">Reservado</option>
              <option value="CONFIDENCIAL">Confidencial</option>
            </select>
          </div>
        </div>

        {/* Lote Físico y Folios */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="loteId" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Lote Físico (Opcional)
            </label>
            <select
              id="loteId"
              {...register('loteId')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Sin lote físico vinculado</option>
              {lotes.map((lote) => (
                <option key={lote.id} value={lote.id}>
                  {lote.codigoLote} ({lote.anioDocumental})
                  {lote.ubicacionFisica ? ` — ${lote.ubicacionFisica}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="foliosTotales"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Folios Físicos
            </label>
            <input
              id="foliosTotales"
              type="number"
              min={0}
              {...register('foliosTotales', { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Etiquetas */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Etiquetas</label>
          {etiquetas.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {etiquetas.map((etq) => {
                const active = selectedEtiquetas.includes(etq.id);
                return (
                  <button
                    key={etq.id}
                    type="button"
                    onClick={() => toggleEtiqueta(etq.id)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: etq.colorHex }}
                    />
                    {etq.nombre}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleCreateQuickTag();
                  }
                }}
                placeholder="Crear y asignar nueva etiqueta (ej. obra menor, licencia)..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button
              type="button"
              disabled={createEtiqueta.isPending || newTagInput.trim().length < 2}
              onClick={() => void handleCreateQuickTag()}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              + Etiqueta
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
