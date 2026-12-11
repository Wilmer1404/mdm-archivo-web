import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import { catalogosKeys } from '@/features/expedientes/hooks';
import type { DepartamentoResponse } from '@/types/api.types';
import { adminApi } from './api';

const deptSchema = z.object({
  sigla: z
    .string()
    .trim()
    .min(2, 'Mínimo 2 caracteres')
    .max(20, 'Máximo 20 caracteres')
    .regex(/^[A-Za-z0-9_-]+$/, 'Solo letras, números, guiones y guiones bajos'),
  nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(150, 'Máximo 150 caracteres'),
  padreId: z.string(),
  descripcion: z.string().trim().max(1000, 'Máximo 1000 caracteres'),
  activo: z.boolean(),
});

type DeptFormValues = z.infer<typeof deptSchema>;

interface DepartamentoFormModalProps {
  open: boolean;
  onClose: () => void;
  departamento: DepartamentoResponse | null;
  allDepartamentos: DepartamentoResponse[];
}

export function DepartamentoFormModal({
  open,
  onClose,
  departamento,
  allDepartamentos,
}: DepartamentoFormModalProps) {
  const isEditing = departamento !== null;
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DeptFormValues>({
    resolver: zodResolver(deptSchema),
    defaultValues: {
      sigla: '',
      nombre: '',
      padreId: '',
      descripcion: '',
      activo: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (departamento) {
      reset({
        sigla: departamento.sigla,
        nombre: departamento.nombre,
        padreId: departamento.padreId ? String(departamento.padreId) : '',
        descripcion: departamento.descripcion ?? '',
        activo: departamento.activo,
      });
    } else {
      reset({
        sigla: '',
        nombre: '',
        padreId: '',
        descripcion: '',
        activo: true,
      });
    }
  }, [open, departamento, reset]);

  const mutation = useMutation({
    mutationFn: async (values: DeptFormValues) => {
      const padreNum = values.padreId ? Number(values.padreId) : null;
      if (isEditing && departamento) {
        return adminApi.actualizarDepartamento(departamento.id, {
          sigla: values.sigla.trim().toUpperCase(),
          nombre: values.nombre.trim(),
          padreId: padreNum,
          descripcion: values.descripcion.trim() || null,
          activo: values.activo,
        });
      }
      return adminApi.crearDepartamento({
        sigla: values.sigla.trim().toUpperCase(),
        nombre: values.nombre.trim(),
        ...(padreNum !== null ? { padreId: padreNum } : {}),
        ...(values.descripcion.trim() ? { descripcion: values.descripcion.trim() } : {}),
      });
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Departamento ${saved.sigla} actualizado correctamente`
          : `Departamento ${saved.sigla} creado correctamente`,
      );
      void queryClient.invalidateQueries({ queryKey: ['admin', 'departamentos'] });
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.departamentos });
      onClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const parentCandidates = allDepartamentos.filter(
    (d) => d.activo && (!departamento || d.id !== departamento.id),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Departamento / Unidad Orgánica' : 'Nueva Área Municipal'}
      subtitle={isEditing && departamento ? `${departamento.sigla} — ${departamento.nombre}` : undefined}
      headerVariant={isEditing ? 'white' : 'navy'}
      icon={
        isEditing ? (
          <Pencil className="h-4 w-4 text-[#1D4ED8]" />
        ) : (
          <Building2 className="h-5 w-5 text-blue-300" />
        )
      }
      maxWidthClass="max-w-lg"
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
            form="departamento-form"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Guardar Cambios' : 'Crear Área'}
          </button>
        </>
      }
    >
      <form
        id="departamento-form"
        onSubmit={handleSubmit((vals) => mutation.mutate(vals))}
        className="space-y-4"
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Sigla <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ej. SGOP"
              {...register('sigla')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.sigla && <p className="mt-1 text-xs text-rose-600">{errors.sigla.message}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nombre Oficial <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ej. Subgerencia de Obras Públicas"
              {...register('nombre')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.nombre && (
              <p className="mt-1 text-xs text-rose-600">{errors.nombre.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Departamento Padre (Organigrama)
          </label>
          <select
            {...register('padreId')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Ninguno (Nodo Raíz)</option>
            {parentCandidates.map((d) => (
              <option key={d.id} value={d.id}>
                {d.sigla} — {d.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Descripción</label>
          <textarea
            rows={3}
            placeholder="Funciones principales del área orgánica..."
            {...register('descripcion')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {isEditing && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              {...register('activo')}
              className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            Departamento activo
          </label>
        )}
      </form>
    </Modal>
  );
}
