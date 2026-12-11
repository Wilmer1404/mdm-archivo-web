import { useMemo } from 'react';
import { useDepartamentosArbol } from '@/features/expedientes/hooks';
import type { DepartamentoNodo } from '@/types/api.types';

interface DepartamentoCascadeSelectProps {
  value: number | '';
  onChange: (departamentoId: number | '') => void;
  layout?: 'inline' | 'grid';
  enabled?: boolean;
  gerenciaLabel?: string;
  subgerenciaLabel?: string;
  gerenciaEmptyLabel?: string;
  subgerenciaEmptyLabel?: string;
  excludeIds?: ReadonlySet<number>;
}

export function DepartamentoCascadeSelect({
  value,
  onChange,
  layout = 'inline',
  enabled = true,
  gerenciaLabel = 'Gerencia',
  subgerenciaLabel = 'Subgerencia',
  gerenciaEmptyLabel = 'Todas las gerencias',
  subgerenciaEmptyLabel = 'Todas las subgerencias',
  excludeIds,
}: DepartamentoCascadeSelectProps) {
  const { data: rawTree = [], isLoading } = useDepartamentosArbol(enabled);

  // Solo unidades activas (15 raíces de nivel 1 y sus subunidades activas)
  const roots = useMemo<DepartamentoNodo[]>(() => {
    return rawTree
      .filter((node) => node.activo && node.padreId === null)
      .map((root) => ({
        ...root,
        hijos: root.hijos.filter((child) => child.activo),
      }));
  }, [rawTree]);

  // Resolver qué gerencia y subgerencia corresponden al value actual
  const { selectedGerencia, selectedGerenciaId, selectedSubgerenciaId } = useMemo(() => {
    if (value === '') {
      return {
        selectedGerencia: null as DepartamentoNodo | null,
        selectedGerenciaId: '' as number | '',
        selectedSubgerenciaId: '' as number | '',
      };
    }

    const rootMatch = roots.find((r) => r.id === value);
    if (rootMatch) {
      return {
        selectedGerencia: rootMatch,
        selectedGerenciaId: rootMatch.id,
        selectedSubgerenciaId: '' as number | '',
      };
    }

    for (const root of roots) {
      const childMatch = root.hijos.find((c) => c.id === value);
      if (childMatch) {
        return {
          selectedGerencia: root,
          selectedGerenciaId: root.id,
          selectedSubgerenciaId: childMatch.id,
        };
      }
    }

    return {
      selectedGerencia: null as DepartamentoNodo | null,
      selectedGerenciaId: '' as number | '',
      selectedSubgerenciaId: '' as number | '',
    };
  }, [roots, value]);

  const availableChildren = useMemo(() => {
    if (!selectedGerencia) return [];
    if (!excludeIds || excludeIds.size === 0) return selectedGerencia.hijos;
    return selectedGerencia.hijos.filter((c) => !excludeIds.has(c.id));
  }, [selectedGerencia, excludeIds]);

  const hasSubunidades = selectedGerencia !== null && selectedGerencia.hijos.length > 0;
  const subDisabled = !selectedGerencia || !hasSubunidades;

  function handleGerenciaChange(raw: string) {
    if (!raw) {
      onChange('');
      return;
    }
    const nextId = Number(raw);
    onChange(nextId);
  }

  function handleSubgerenciaChange(raw: string) {
    if (!raw) {
      onChange(selectedGerenciaId);
      return;
    }
    onChange(Number(raw));
  }

  if (layout === 'grid') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            {gerenciaLabel}
          </label>
          <select
            value={selectedGerenciaId}
            disabled={isLoading}
            onChange={(e) => handleGerenciaChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
          >
            <option value="">{isLoading ? 'Cargando gerencias...' : gerenciaEmptyLabel}</option>
            {roots.map((root) => (
              <option key={root.id} value={root.id}>
                {root.sigla} — {root.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            {subgerenciaLabel}
          </label>
          <select
            value={selectedSubgerenciaId}
            disabled={subDisabled}
            onChange={(e) => handleSubgerenciaChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">
              {!selectedGerencia
                ? 'Todas'
                : hasSubunidades
                  ? subgerenciaEmptyLabel
                  : 'Sin subgerencias'}
            </option>
            {availableChildren.map((child) => (
              <option key={child.id} value={child.id}>
                {child.sigla} — {child.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <span>{gerenciaLabel}:</span>
        <select
          value={selectedGerenciaId}
          disabled={isLoading}
          onChange={(e) => handleGerenciaChange(e.target.value)}
          className="max-w-[230px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
        >
          <option value="">{isLoading ? 'Cargando...' : gerenciaEmptyLabel}</option>
          {roots.map((root) => (
            <option key={root.id} value={root.id}>
              {root.sigla} — {root.nombre}
            </option>
          ))}
        </select>
      </label>

      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <span>{subgerenciaLabel}:</span>
        <select
          value={selectedSubgerenciaId}
          disabled={subDisabled}
          onChange={(e) => handleSubgerenciaChange(e.target.value)}
          className="max-w-[230px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
        >
          <option value="">
            {!selectedGerencia
              ? 'Todas'
              : hasSubunidades
                ? subgerenciaEmptyLabel
                : 'Sin subgerencias'}
          </option>
          {availableChildren.map((child) => (
            <option key={child.id} value={child.id}>
              {child.sigla} — {child.nombre}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
