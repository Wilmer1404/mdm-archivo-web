import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Star, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import type {
  DepartamentoResponse,
  RoleResponse,
  UsuarioDepartamentoInput,
  UsuarioResponse,
} from '@/types/api.types';
import { adminApi } from './api';

const userSchema = z.object({
  dni: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'El DNI debe contener exactamente 8 dígitos'),
  nombres: z.string().trim().min(2, 'Mínimo 2 caracteres').max(120),
  apellidos: z.string().trim().min(2, 'Mínimo 2 caracteres').max(120),
  correo: z.string().trim().email('Correo electrónico inválido').max(150),
  cargo: z.string().trim().max(120),
  rolId: z.number().int().min(1, 'Selecciona un rol'),
  password: z.string().max(128),
  activo: z.boolean(),
});

type UserFormValues = z.infer<typeof userSchema>;

interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  usuario: UsuarioResponse | null;
  roles: RoleResponse[];
  departamentos: DepartamentoResponse[];
}

export function UserFormModal({
  open,
  onClose,
  usuario,
  roles,
  departamentos,
}: UserFormModalProps) {
  const isEditing = usuario !== null;
  const queryClient = useQueryClient();

  const [assignedDepts, setAssignedDepts] = useState<UsuarioDepartamentoInput[]>([]);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      dni: '',
      nombres: '',
      apellidos: '',
      correo: '',
      cargo: '',
      rolId: 0,
      password: '',
      activo: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setPasswordError(null);
    if (usuario) {
      reset({
        dni: usuario.dni,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        correo: usuario.correo,
        cargo: usuario.cargo ?? '',
        rolId: usuario.rol.id,
        password: '',
        activo: usuario.activo,
      });
      setAssignedDepts(
        usuario.departamentos.map((d) => ({
          departamentoId: d.id,
          esJefeArea: d.esJefeArea,
        })),
      );
    } else {
      reset({
        dni: '',
        nombres: '',
        apellidos: '',
        correo: '',
        cargo: '',
        rolId: roles[0]?.id ?? 0,
        password: '',
        activo: true,
      });
      setAssignedDepts([]);
    }
  }, [open, usuario, roles, reset]);

  function toggleDept(departamentoId: number) {
    setAssignedDepts((prev) => {
      const exists = prev.some((d) => d.departamentoId === departamentoId);
      if (exists) {
        return prev.filter((d) => d.departamentoId !== departamentoId);
      }
      return [...prev, { departamentoId, esJefeArea: false }];
    });
  }

  function toggleJefe(departamentoId: number) {
    setAssignedDepts((prev) =>
      prev.map((d) =>
        d.departamentoId === departamentoId ? { ...d, esJefeArea: !d.esJefeArea } : d,
      ),
    );
  }

  const mutation = useMutation({
    mutationFn: async (values: UserFormValues) => {
      if (isEditing && usuario) {
        return adminApi.actualizarUsuario(usuario.id, {
          dni: values.dni.trim(),
          nombres: values.nombres.trim(),
          apellidos: values.apellidos.trim(),
          correo: values.correo.trim().toLowerCase(),
          rolId: values.rolId,
          cargo: values.cargo.trim() || null,
          activo: values.activo,
          departamentos: assignedDepts,
          ...(values.password.trim().length > 0 ? { password: values.password } : {}),
        });
      }

      return adminApi.crearUsuario({
        dni: values.dni.trim(),
        nombres: values.nombres.trim(),
        apellidos: values.apellidos.trim(),
        correo: values.correo.trim().toLowerCase(),
        password: values.password,
        rolId: values.rolId,
        ...(values.cargo.trim() ? { cargo: values.cargo.trim() } : {}),
        activo: values.activo,
        departamentos: assignedDepts,
      });
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Usuario ${saved.nombres} ${saved.apellidos} actualizado`
          : `Usuario ${saved.nombres} ${saved.apellidos} registrado`,
      );
      void queryClient.invalidateQueries({ queryKey: ['admin', 'usuarios'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'departamentos'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
      onClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  function onSubmit(values: UserFormValues) {
    setPasswordError(null);
    if (!isEditing && values.password.length < 8) {
      setPasswordError('La contraseña inicial es obligatoria y debe tener al menos 8 caracteres.');
      return;
    }
    if (isEditing && values.password.length > 0 && values.password.length < 8) {
      setPasswordError('Si cambias la contraseña, debe tener al menos 8 caracteres.');
      return;
    }
    mutation.mutate(values);
  }

  const activeDepartamentos = departamentos.filter((d) => d.activo);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Usuario del Sistema' : 'Registrar Nuevo Usuario'}
      subtitle={isEditing && usuario ? `DNI ${usuario.dni} — ${usuario.correo}` : undefined}
      headerVariant={isEditing ? 'white' : 'navy'}
      icon={
        isEditing ? (
          <Pencil className="h-4 w-4 text-[#1D4ED8]" />
        ) : (
          <UserPlus className="h-5 w-5 text-blue-300" />
        )
      }
      maxWidthClass="max-w-2xl"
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
            form="user-admin-form"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Guardar Cambios' : 'Crear Usuario'}
          </button>
        </>
      }
    >
      <form
        id="user-admin-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              DNI (8 dígitos) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              maxLength={8}
              placeholder="45678912"
              {...register('dni')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.dni && <p className="mt-1 text-xs text-rose-600">{errors.dni.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nombres <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ej. María Elena"
              {...register('nombres')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.nombres && (
              <p className="mt-1 text-xs text-rose-600">{errors.nombres.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Apellidos <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ej. Quispe Mendoza"
              {...register('apellidos')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.apellidos && (
              <p className="mt-1 text-xs text-rose-600">{errors.apellidos.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Correo Institucional <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              placeholder="usuario@munimarcona.gob.pe"
              {...register('correo')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.correo && (
              <p className="mt-1 text-xs text-rose-600">{errors.correo.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Cargo</label>
            <input
              type="text"
              placeholder="Ej. Especialista en Archivo Digital"
              {...register('cargo')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Rol RBAC <span className="text-rose-500">*</span>
            </label>
            <select
              {...register('rolId', { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value={0}>Seleccionar rol...</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.codigo} — {r.nombre}
                </option>
              ))}
            </select>
            {errors.rolId && <p className="mt-1 text-xs text-rose-600">{errors.rolId.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              {isEditing ? 'Nueva Contraseña (opcional)' : 'Contraseña Inicial *'}
            </label>
            <input
              type="password"
              autoComplete="new-password"
              placeholder={isEditing ? 'Dejar vacío para mantener actual' : 'Mínimo 8 caracteres'}
              {...register('password')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {passwordError && <p className="mt-1 text-xs text-rose-600">{passwordError}</p>}
          </div>
        </div>

        {/* Asignación multidepartamental + toggle Jefe de Área */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Áreas Asignadas (Multidepartamental)
            </label>
            <span className="text-[11px] text-slate-500">
              Marca la estrella para asignar como Jefe de Área
            </span>
          </div>

          <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            {activeDepartamentos.map((dept) => {
              const assigned = assignedDepts.find((d) => d.departamentoId === dept.id);
              return (
                <div
                  key={dept.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                    assigned
                      ? 'border-blue-200 bg-blue-50/60'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={Boolean(assigned)}
                      onChange={() => toggleDept(dept.id)}
                      className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span className="font-semibold text-slate-800">{dept.sigla}</span>
                    <span className="truncate text-slate-600">{dept.nombre}</span>
                  </label>

                  {assigned && (
                    <button
                      type="button"
                      onClick={() => toggleJefe(dept.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                        assigned.esJefeArea
                          ? 'border-amber-300 bg-amber-50 text-amber-700'
                          : 'border-slate-200 bg-white text-slate-500 hover:text-amber-700'
                      }`}
                    >
                      <Star
                        className={`h-3 w-3 ${
                          assigned.esJefeArea ? 'fill-amber-400 text-amber-500' : ''
                        }`}
                      />
                      Jefe de Área
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            {...register('activo')}
            className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
          />
          Cuenta activa (al desactivar se revocan automáticamente las sesiones)
        </label>
      </form>
    </Modal>
  );
}
