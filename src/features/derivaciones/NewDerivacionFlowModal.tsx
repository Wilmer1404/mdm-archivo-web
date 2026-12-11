import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Loader2, Search, Send } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { expedientesApi } from '@/features/expedientes/api';
import { DerivarModal } from '@/features/expedientes/DerivarModal';
import type { ExpedienteListItem } from '@/types/api.types';

interface NewDerivacionFlowModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewDerivacionFlowModal({ open, onClose }: NewDerivacionFlowModalProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedExpediente, setSelectedExpediente] = useState<ExpedienteListItem | null>(null);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setDebouncedSearch('');
      setSelectedExpediente(null);
    }
  }, [open]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const query = useQuery({
    queryKey: ['expedientes', 'selector-derivar', debouncedSearch],
    queryFn: () =>
      expedientesApi.listar({
        page: 1,
        limit: 20,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
    enabled: open && selectedExpediente === null,
  });

  if (selectedExpediente) {
    return (
      <DerivarModal
        open={open}
        onClose={() => {
          void queryClient.invalidateQueries({ queryKey: ['derivaciones'] });
          setSelectedExpediente(null);
          onClose();
        }}
        expediente={{
          id: selectedExpediente.id,
          codigoExpediente: selectedExpediente.codigoExpediente,
          asunto: selectedExpediente.asunto,
        }}
      />
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva Derivación — Seleccionar Expediente"
      headerVariant="navy"
      icon={<Send className="h-5 w-5 text-blue-300" />}
      maxWidthClass="max-w-xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
      }
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar expediente por código o asunto..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
          {query.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
            </div>
          ) : !query.data || query.data.items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No se encontraron expedientes disponibles para derivar.
            </p>
          ) : (
            query.data.items.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => setSelectedExpediente(exp)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-[#1D4ED8] hover:bg-blue-50/30 transition-all"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1D4ED8]">{exp.codigoExpediente}</p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                    {exp.asunto}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
