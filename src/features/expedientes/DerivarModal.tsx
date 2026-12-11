import { useEffect, useMemo, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/features/auth/AuthContext';
import type { TipoVinculoDerivacion } from '@/types/api.types';
import { useDepartamentos, useDerivarExpedienteMutation } from './hooks';

interface DerivarTarget {
  id: string;
  codigoExpediente: string;
  asunto: string;
}

interface DerivarModalProps {
  open: boolean;
  onClose: () => void;
  expediente: DerivarTarget | null;
}

interface VinculoCardOption {
  value: TipoVinculoDerivacion;
  title: string;
  description: string;
  puedeEditar: boolean;
}

const VINCULO_OPTIONS: readonly VinculoCardOption[] = [
  {
    value: 'ASIGNADO',
    title: 'Asignado con edición',
    description: 'El área receptora puede adjuntar informes, emitir proveídos y derivar.',
    puedeEditar: true,
  },
  {
    value: 'COPIA',
    title: 'Copia Informativa',
    description: 'Acceso de lectura y descarga para seguimiento administrativo.',
    puedeEditar: false,
  },
  {
    value: 'CONSULTA',
    title: 'Solo Consulta',
    description: 'Visualización temporal en visor documental sin descarga ni edición.',
    puedeEditar: false,
  },
];

export function DerivarModal({ open, onClose, expediente }: DerivarModalProps) {
  const { user } = useAuth();
  const { data: departamentos = [] } = useDepartamentos(open);
  const derivarMutation = useDerivarExpedienteMutation();

  const isGlobalUser =
    user?.rol.codigo === 'ADMIN' || user?.rol.codigo === 'ARCHIVO_CENTRAL';

  const originOptions = useMemo(() => {
    if (isGlobalUser) {
      return departamentos.filter((d) => d.activo);
    }
    return (user?.departamentos ?? []).map((d) => ({
      id: d.id,
      sigla: d.sigla,
      nombre: d.nombre,
    }));
  }, [isGlobalUser, departamentos, user]);

  const [origenId, setOrigenId] = useState<number | ''>('');
  const [destinoId, setDestinoId] = useState<number | ''>('');
  const [tipoVinculo, setTipoVinculo] = useState<TipoVinculoDerivacion>('ASIGNADO');
  const [observacion, setObservacion] = useState('');

  useEffect(() => {
    if (!open) return;
    const defaultOrigin = user?.departamentos[0]?.id ?? originOptions[0]?.id ?? '';
    setOrigenId(defaultOrigin);
    setDestinoId('');
    setTipoVinculo('ASIGNADO');
    setObservacion('');
  }, [open, user, originOptions]);

  const destinoOptions = useMemo(
    () => departamentos.filter((d) => d.activo && d.id !== origenId),
    [departamentos, origenId],
  );

  const showOriginSelector = originOptions.length > 1 || isGlobalUser;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!expediente) return;

    if (origenId === '') {
      toast.error('Debes seleccionar el departamento de origen.');
      return;
    }
    if (destinoId === '') {
      toast.error('Debes seleccionar el departamento destino.');
      return;
    }
    if (origenId === destinoId) {
      toast.error('El departamento origen y destino deben ser distintos.');
      return;
    }

    const selectedOption = VINCULO_OPTIONS.find((opt) => opt.value === tipoVinculo);

    try {
      await derivarMutation.mutateAsync({
        expedienteId: expediente.id,
        payload: {
          departamentoOrigenId: Number(origenId),
          departamentoDestinoId: Number(destinoId),
          tipoVinculo,
          puedeEditar: selectedOption?.puedeEditar ?? tipoVinculo === 'ASIGNADO',
          ...(observacion.trim() ? { observacion: observacion.trim() } : {}),
        },
      });
      toast.success(`Expediente ${expediente.codigoExpediente} derivado correctamente`);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open && expediente !== null}
      onClose={onClose}
      title="Derivar / Compartir Expediente"
      subtitle={expediente ? `${expediente.codigoExpediente} — ${expediente.asunto}` : undefined}
      headerVariant="white"
      maxWidthClass="max-w-lg"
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
            form="derivar-expediente-form"
            disabled={derivarMutation.isPending || destinoId === '' || origenId === ''}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {derivarMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Confirmar Derivación
          </button>
        </>
      }
    >
      <form id="derivar-expediente-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {showOriginSelector && (
          <div>
            <label
              htmlFor="departamentoOrigenId"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Departamento Origen
            </label>
            <select
              id="departamentoOrigenId"
              value={origenId}
              onChange={(e) => {
                const next = e.target.value ? Number(e.target.value) : '';
                setOrigenId(next);
                if (next === destinoId) setDestinoId('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Seleccionar área origen...</option>
              {originOptions.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.sigla} — {dept.nombre}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="departamentoDestinoId"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Departamento Destino <span className="text-rose-500">*</span>
          </label>
          <select
            id="departamentoDestinoId"
            value={destinoId}
            onChange={(e) => setDestinoId(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Seleccionar departamento destino...</option>
            {destinoOptions.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.sigla} — {dept.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* 3 Radio Cards para Tipo de Vínculo */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-700">Tipo de Vínculo</span>
          <div className="space-y-2.5">
            {VINCULO_OPTIONS.map((option) => {
              const selected = tipoVinculo === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ${
                    selected
                      ? 'border-[#1D4ED8] bg-blue-50/40 ring-1 ring-[#1D4ED8]'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="tipoVinculo"
                    value={option.value}
                    checked={selected}
                    onChange={() => setTipoVinculo(option.value)}
                    className="mt-0.5 h-4 w-4 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{option.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                      {option.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="observacionDerivacion"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Observación o Proveído
          </label>
          <textarea
            id="observacionDerivacion"
            rows={3}
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            placeholder="Indica el motivo de la derivación, plazo de atención o instrucciones..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </form>
    </Modal>
  );
}
