import { useState } from 'react';
import { Building2, ChevronDown, ChevronRight } from 'lucide-react';
import type { DepartamentoNodo } from '@/types/api.types';

interface DepartamentosTreeProps {
  nodes: DepartamentoNodo[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  showAllOption?: boolean;
}

interface TreeNodeRowProps {
  node: DepartamentoNodo;
  depth: number;
  selectedId: number | null;
  onSelect: (id: number) => void;
}

function TreeNodeRow({ node, depth, selectedId, onSelect }: TreeNodeRowProps) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.hijos.length > 0;
  const isSelected = selectedId === node.id;

  return (
    <div>
      <div
        className={`group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors cursor-pointer ${
          isSelected
            ? 'bg-blue-50 text-[#1D4ED8] font-semibold'
            : 'text-slate-700 hover:bg-slate-100/80'
        }`}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        onClick={() => onSelect(node.id)}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((prev) => !prev);
              }}
              aria-label={expanded ? 'Colapsar' : 'Expandir'}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          ) : (
            <span className="inline-block w-4 shrink-0" />
          )}

          <span
            className={`truncate ${!node.activo ? 'line-through text-slate-400' : ''}`}
            title={`${node.sigla} — ${node.nombre}`}
          >
            {node.nombre}
          </span>
        </div>

        <span
          className={`inline-flex h-5 min-w-[22px] shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
            isSelected
              ? 'bg-[#1D4ED8] text-white'
              : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200/70'
          }`}
          title={`${node._count.usuarios} usuario(s) · ${node._count.expedientes} expediente(s)`}
        >
          {node._count.usuarios}
        </span>
      </div>

      {hasChildren && expanded && (
        <div className="mt-0.5 border-l border-slate-200/70 ml-3.5">
          {node.hijos.map((child) => (
            <TreeNodeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function DepartamentosTree({
  nodes,
  selectedId,
  onSelect,
  showAllOption = true,
}: DepartamentosTreeProps) {
  return (
    <div className="space-y-1">
      {showAllOption && (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors ${
            selectedId === null
              ? 'bg-blue-50 font-semibold text-[#1D4ED8]'
              : 'text-slate-600 hover:bg-slate-100/80'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5" />
            Todas las áreas
          </span>
        </button>
      )}

      {nodes.map((node) => (
        <TreeNodeRow
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedId}
          onSelect={(id) => onSelect(id)}
        />
      ))}
    </div>
  );
}
