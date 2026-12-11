import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Building2, Loader2, Pencil, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/auth/AuthContext';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { catalogosKeys } from '@/features/expedientes/hooks';
import type { DepartamentoResponse } from '@/types/api.types';
import { adminApi } from './api';
import { DepartamentoFormModal } from './DepartamentoFormModal';
import { DepartamentosTree } from './DepartamentosTree';

export function DepartamentosTab() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();

  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartamentoResponse | null>(null);

  const arbolQuery = useQuery({
    queryKey: ['admin', 'departamentos', 'arbol', incluirInactivos],
    queryFn: () => adminApi.obtenerArbolDepartamentos(incluirInactivos),
    enabled: hasPermission('departamentos.ver'),
  });

  const listQuery = useQuery({
    queryKey: ['admin', 'departamentos', 'list', incluirInactivos],
    queryFn: () =>
      adminApi.listarDepartamentos(incluirInactivos ? undefined : { activo: true }),
    enabled: hasPermission('departamentos.ver'),
  });

  const desactivarMutation = useMutation({
    mutationFn: (id: number) => adminApi.desactivarDepartamento(id),
    onSuccess: (updated) => {
      toast.success(`Departamento ${updated.sigla} desactivado correctamente`);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'departamentos'] });
      void queryClient.invalidateQueries({ queryKey: catalogosKeys.departamentos });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  const filteredList = useMemo(() => {
    const items = listQuery.data ?? [];
    const term = search.trim().toLowerCase();
    return items.filter((d) => {
      if (selectedId !== null && d.id !== selectedId && d.padreId !== selectedId) {
        return false;
      }
      if (!term) return true;
      return (
        d.sigla.toLowerCase().includes(term) ||
        d.nombre.toLowerCase().includes(term) ||
        (d.descripcion?.toLowerCase().includes(term) ?? false)
      );
    });
  }, [listQuery.data, search, selectedId]);

  function handleDesactivar(dept: DepartamentoResponse) {
    const ok = window.confirm(
      `¿Desactivar el departamento "${dept.sigla} — ${dept.nombre}"? (No se permite si tiene subdepartamentos activos).`,
    );
    if (!ok) return;
    desactivarMutation.mutate(dept.id);
  }

  if (!hasPermission('departamentos.ver')) {
    return (
      <EmptyState
        title="Acceso restringido"
        description="No cuentas con permisos para consultar la estructura orgánica municipal."
      />
    );
  }

  return (
    <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
      {/* Árbol jerárquico */}
      <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs xl:w-[290px]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
            <h2 className="truncate text-sm font-bold text-slate-900">Organigrama Jerárquico</h2>
          </div>
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] text-slate-600">
            <input
              type="checkbox"
              checked={incluirInactivos}
              onChange={(e) => setIncluirInactivos(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-[#1D4ED8]"
            />
            Inactivos
          </label>
        </div>

        <div className="mt-3 max-h-[540px] overflow-y-auto pr-1">
          {arbolQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
            </div>
          ) : (
            <DepartamentosTree
              nodes={arbolQuery.data ?? []}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          )}
        </div>
      </aside>

      {/* Tabla plana CRUD */}
      <section className="min-w-0 flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            Unidades Orgánicas ({filteredList.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar sigla o nombre..."
                className="w-52 rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>

            <PermissionGate permission="departamentos.crear">
              <button
                type="button"
                onClick={() => {
                  setEditingDept(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nueva Área
              </button>
            </PermissionGate>
          </div>
        </div>

        {listQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
          </div>
        ) : filteredList.length === 0 ? (
          <EmptyState
            className="border-0 py-10"
            title="Sin unidades orgánicas"
            description="No hay departamentos que coincidan con el criterio seleccionado."
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Sigla y Nombre
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Depende de
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Usuarios / Exp.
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
                {filteredList.map((dept) => (
                  <tr key={dept.id} className="hover:bg-slate-50/60 align-top">
                    <td className="min-w-[260px] max-w-md px-4 py-3">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 shrink-0 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                          {dept.sigla}
                        </span>
                        <div className="min-w-0">
                          <p
                            className="line-clamp-2 font-semibold leading-snug text-slate-900"
                            title={dept.nombre}
                          >
                            {dept.nombre}
                          </p>
                          {dept.descripcion && (
                            <p
                              className="mt-0.5 line-clamp-1 text-[11px] text-slate-500"
                              title={dept.descripcion}
                            >
                              {dept.descripcion}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="max-w-[220px] px-4 py-3 text-slate-600">
                      {dept.padre ? (
                        <span
                          className="block truncate"
                          title={`${dept.padre.sigla} — ${dept.padre.nombre}`}
                        >
                          <strong className="font-semibold text-slate-700">
                            {dept.padre.sigla}
                          </strong>{' '}
                          — {dept.padre.nombre}
                        </span>
                      ) : (
                        <span className="text-slate-400">Nivel Raíz</span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      <span className="font-semibold text-slate-800">{dept._count.usuarios}</span>{' '}
                      usr &bull;{' '}
                      <span className="font-semibold text-slate-800">
                        {dept._count.expedientes}
                      </span>{' '}
                      exp
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant={dept.activo ? 'emerald' : 'slate'}>
                        {dept.activo ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <PermissionGate permission="departamentos.editar">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Editar departamento"
                            onClick={() => {
                              setEditingDept(dept);
                              setModalOpen(true);
                            }}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#1D4ED8]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          {dept.activo && (
                            <button
                              type="button"
                              title="Desactivar departamento"
                              disabled={desactivarMutation.isPending}
                              onClick={() => handleDesactivar(dept)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </PermissionGate>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DepartamentoFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingDept(null);
        }}
        departamento={editingDept}
        allDepartamentos={listQuery.data ?? []}
      />
    </div>
  );
}
