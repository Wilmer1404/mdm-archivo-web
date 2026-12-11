import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Archive, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { DepartamentoCascadeSelect } from '@/components/ui/DepartamentoCascadeSelect';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/features/auth/AuthContext';
import { catalogosKeys } from '@/features/expedientes/hooks';
import type { EstadoLote, LoteResponse } from '@/types/api.types';
import { lotesApi } from './api';

const currentYear = new Date().getFullYear();

const loteSchema = z.object({
  codigoLote: z
    .string()
    .trim()
    .min(3, 'El código debe tener al menos 3 caracteres')
    .max(50, 'Máximo 50 caracteres'),
  anioDocumental: z
    .number({ invalid_type_error: 'Ingresa un año válido' })
    .int()
    .min(1990, 'El año mínimo es 1990')
    .max(2100, 'El año máximo es 2100'),
  ubicacionFisica: z.string().trim().max(255),
  totalProcesado: z.number().int().min(0, 'Debe ser mayor o igual a 0'),
  estado: z.enum(['ABIERTO', 'EN_PROCESO', 'CERRADO', 'VERIFICADO']),
});

type LoteFormValues = z.infer<typeof loteSchema>;

interface LoteFormModalProps {
  open: boolean;
  onClose: () => void;
  lote: LoteResponse | null;
}

export function LoteFormModal({ open, onClose, lote }: LoteFormModalProps) {
  const isEditing = lote !== null;
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const canVerify = hasPermission('lotes.verificar');

  const [departamentoId, setDepartamentoId] = useState<number | ''>('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LoteFormValues>({
    resolver: zodResolver(loteSchema),
    defaultValues: {
      codigoLote: '',
      anioDocumental: currentYear,
      ubicacionFisica: '',
      totalProcesado: 0,
      estado: 'ABIERTO',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (lote) {
      reset({
        codigoLote: lote.codigoLote,
        anioDocumental: lote.anioDocumental,
        ubicacionFisica: lote.ubicacionFisica ?? '',
        totalProcesado: lote.totalProcesado,
        estado: lote.estado,
      });
      setDepartamentoId(lote.departamento ? lote.departamento.id : '');
    } else {
      reset({
        codigoLote: '',
        anioDocumental: currentYear,
        ubicacionFisica: '',
        totalProcesado: 0,
        estado: 'ABIERTO',
      });
      setDepartamentoId('');
    }
  }, [open, lote, reset]);

  const mutation = useMutation({
    mutationFn: async (values: LoteFormValues) => {
      if (isEditing && lote) {
        return lotesApi.actualizar(lote.id, {
          ubicacionFisica: values.ubicacionFisica.trim() || null,
          totalProcesado: values.totalProcesado,
          departamentoId: departamentoId !== '' ? Number(departamentoId) : null,
          estado: values.estado as EstadoLote,
        });
      }
      return lotesApi.crear({
        codigoLote: values.codigoLote.trim().toUpperCase(),
        anioDocumental: values.anioDocumental,
        ...(departamentoId !== '' ? { departamentoId: Number(departamentoId) } : {}),
        ...(values.ubicacionFisica.trim() ? { ubicacionFisica: values.ubicacionFisica.trim() } : {}),
      });
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Lote ${saved.codigoLote} actualizado correctamente`
          : `Lote ${saved.codigoLote} creado correctamente`,
      );
      void queryClient.invalidateQueries({ queryKey: ['lotes'] });
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.lotes });
      onClose();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  function onSubmit(values: LoteFormValues) {
    mutation.mutate(values);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Lote y Control de Estado' : 'Crear Nuevo Lote Físico'}
      subtitle={isEditing && lote ? `${lote.codigoLote} — Año ${lote.anioDocumental}` : undefined}
      headerVariant={isEditing ? 'white' : 'navy'}
      icon={
        isEditing ? (
          <Pencil className="h-4 w-4 text-[#1D4ED8]" />
        ) : (
          <Archive className="h-5 w-5 text-blue-300" />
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
            form="lote-form"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Guardar Cambios' : 'Crear Lote'}
          </button>
        </>
      }
    >
      <form id="lote-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Código de Lote <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              disabled={isEditing}
              placeholder="Ej. LOT-2023-GDTI-001"
              {...register('codigoLote')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.codigoLote && (
              <p className="mt-1 text-xs text-rose-600">{errors.codigoLote.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Año Documental <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={1990}
              max={2100}
              disabled={isEditing}
              {...register('anioDocumental', { valueAsNumber: true })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {errors.anioDocumental && (
              <p className="mt-1 text-xs text-rose-600">{errors.anioDocumental.message}</p>
            )}
          </div>
        </div>

        {/* Selector en cascada Gerencia -> Subgerencia */}
        <DepartamentoCascadeSelect
          value={departamentoId}
          onChange={setDepartamentoId}
          layout="grid"
          enabled={open}
          gerenciaLabel="Gerencia / Oficina General"
          subgerenciaLabel="Subgerencia / Oficina (Opcional)"
          gerenciaEmptyLabel="Archivo Central / Sin área específica"
          subgerenciaEmptyLabel="Toda la Gerencia"
        />

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Ubicación Física (Anaquel / Caja / Estante)
          </label>
          <input
            type="text"
            placeholder="Ej. Archivo Central - Estante B - Nivel 3 - Caja 14"
            {...register('ubicacionFisica')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {isEditing && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Documentos Procesados
              </label>
              <input
                type="number"
                min={0}
                {...register('totalProcesado', { valueAsNumber: true })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Estado del Lote
              </label>
              <select
                {...register('estado')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="ABIERTO">Abierto</option>
                <option value="EN_PROCESO">En Proceso</option>
                <option value="CERRADO">Cerrado</option>
                <option value="VERIFICADO" disabled={!canVerify && lote?.estado !== 'VERIFICADO'}>
                  Verificado {!canVerify ? '(requiere permiso lotes.verificar)' : ''}
                </option>
              </select>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
