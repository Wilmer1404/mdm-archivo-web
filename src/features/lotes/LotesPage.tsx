import { useSearchParams } from 'react-router-dom';
import { Archive, UploadCloud } from 'lucide-react';
import { CargaMasivaTab } from './CargaMasivaTab';
import { LotesControlTab } from './LotesControlTab';

type LotesTab = 'control' | 'carga';

export function LotesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: LotesTab = searchParams.get('tab') === 'carga' ? 'carga' : 'control';
  const loteIdParam = searchParams.get('loteId') ?? '';

  function selectTab(tab: LotesTab, loteId?: string) {
    const next = new URLSearchParams();
    if (tab === 'carga') {
      next.set('tab', 'carga');
      if (loteId) next.set('loteId', loteId);
    }
    setSearchParams(next);
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Encabezado global del módulo */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Carga Masiva y Control de Lotes Históricos (5 Años)
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Digitalización de acervo documental 2021-2026 · Archivo Central de la Municipalidad
          Distrital de Marcona
        </p>
      </div>

      {/* 2 Pestañas superiores claras */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          type="button"
          onClick={() => selectTab('control')}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
            activeTab === 'control'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Archive className="h-4 w-4" />
          Control de Lotes Históricos
        </button>

        <button
          type="button"
          onClick={() => selectTab('carga', loteIdParam || undefined)}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
            activeTab === 'carga'
              ? 'border-[#1D4ED8] text-[#1D4ED8]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <UploadCloud className="h-4 w-4" />
          Carga Masiva e Indexación
        </button>
      </div>

      {activeTab === 'control' ? (
        <LotesControlTab onGoToCarga={(loteId) => selectTab('carga', loteId)} />
      ) : (
        <CargaMasivaTab initialLoteId={loteIdParam} />
      )}
    </div>
  );
}
