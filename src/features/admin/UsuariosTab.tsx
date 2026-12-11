import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Ban,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { Badge, getDepartamentoVariant, RolBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { useAuth } from '@/features/auth/AuthContext';
import { PermissionGate } from '@/features/auth/PermissionGate';
import type { UsuarioResponse } from '@/types/api.types';
import { adminApi } from './api';
import { DepartamentoFormModal } from './DepartamentoFormModal';
import { DepartamentosTree } from './DepartamentosTree';
import { UserFormModal } from './UserFormModal';

export function UsuariosTab() {
  const queryClient = useQueryClient();
  const { user: currentUser, hasPermission } = useAuth();

  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [rolId, setRolId] = useState<number | ''>('');
  const [activoFilter, setActivoFilter] = useState<'' | 'true' | 'false'>('');
  const [page, setPage] = useState(1);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UsuarioResponse | null>(null);
  const [newDeptModalOpen, setNewDeptModalOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const arbolQuery = useQuery({
    queryKey: ['admin', 'departamentos', 'arbol'],
    queryFn: () => adminApi.obtenerArbolDepartamentos(false),
    enabled: hasPermission('departamentos.ver'),
  });

  const deptosListQuery = useQuery({
    queryKey: ['admin', 'departamentos', 'flat'],
    queryFn: () => adminApi.listarDepartamentos({ activo: true }),
    enabled: hasPermission('departamentos.ver'),
  });

  const rolesQuery = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => adminApi.listarRoles(),
    enabled: hasPermission('usuarios.ver'),
  });

  const usuariosParams = useMemo(
    () => ({
      page,
      limit: 12,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(selectedDeptId !== null ? { departamentoId: selectedDeptId } : {}),
      ...(rolId !== '' ? { rolId } : {}),
      ...(activoFilter !== '' ? { activo: activoFilter === 'true' } : {}),
    }),
    [page, debouncedSearch, selectedDeptId, rolId, activoFilter],
  );

  const usuariosQuery = useQuery({
    queryKey: ['admin', 'usuarios', usuariosParams],
    queryFn: () => adminApi.listarUsuarios(usuariosParams),
    enabled: hasPermission('usuarios.ver'),
    placeholderData: (prev) => prev,
  });

  const revocarMutation = useMutation({
    mutationFn: (id: string) => adminApi.revocarSesionesUsuario(id),
    onSuccess: (res) => {
      toast.success(
        `Se revocaron ${res.sesionesRevocadas} sesión(es) activa(s) correctamente.`,
      );
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const eliminarMutation = useMutation({
    mutationFn: (id: string) => adminApi.eliminarUsuario(id),
    onSuccess: () => {
      toast.success('Usuario desactivado y sesiones revocadas');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'usuarios'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'departamentos'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  function handleRevocar(target: UsuarioResponse) {
    const ok = window.confirm(
      `¿Confirmas revocar todas las sesiones activas de ${target.nombres} ${target.apellidos} (DNI ${target.dni})?`,
    );
    if (!ok) return;
    revocarMutation.mutate(target.id);
  }

  function handleEliminar(target: UsuarioResponse) {
    const ok = window.confirm(
      `¿Confirmas desactivar / eliminar lógicamente al usuario ${target.nombres} ${target.apellidos}? Sus sesiones serán revocadas inmediatamente.`,
    );
    if (!ok) return;
    eliminarMutation.mutate(target.id);
  }

  if (!hasPermission('usuarios.ver')) {
    return (
      <EmptyState
        title="Acceso restringido"
        description="No cuentas con el permiso usuarios.ver para administrar usuarios del sistema."
      />
    );
  }

  return (
    <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
      {/* Panel izquierdo: Estructura Orgánica Municipal */}
      <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs xl:w-[290px]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900 leading-tight">
            Estructura Orgánica Municipal
          </h2>
          <PermissionGate permission="departamentos.crear">
            <button
              type="button"
              onClick={() => setNewDeptModalOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-100/70 transition-colors"
            >
              <Plus className="h-3 w-3" />
              Nueva Área
            </button>
          </PermissionGate>
        </div>

        <div className="mt-3 max-h-[560px] overflow-y-auto pr-1">
          {arbolQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
            </div>
          ) : arbolQuery.data && arbolQuery.data.length > 0 ? (
            <DepartamentosTree
              nodes={arbolQuery.data}
              selectedId={selectedDeptId}
              onSelect={(id) => {
                setSelectedDeptId(id);
                setPage(1);
              }}
            />
          ) : (
            <p className="py-6 text-center text-xs text-slate-400">
              Sin estructura orgánica cargada.
            </p>
          )}
        </div>
      </aside>

      {/* Panel derecho: Usuarios del Sistema */}
      <section className="min-w-0 flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Usuarios del Sistema</h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por DNI, nombre o correo..."
                className="w-56 rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={rolId}
              onChange={(e) => {
                setRolId(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">Todos los roles</option>
              {(rolesQuery.data ?? []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.codigo}
                </option>
              ))}
            </select>

            <select
              value={activoFilter}
              onChange={(e) => {
                setActivoFilter(e.target.value as '' | 'true' | 'false');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">Todos</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>

            <PermissionGate permission="usuarios.crear">
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null);
                  setUserModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Nuevo Usuario
              </button>
            </PermissionGate>
          </div>
        </div>

        {usuariosQuery.isError ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <AlertCircle className="h-7 w-7 text-rose-500" />
            <p className="mt-2 text-xs text-rose-700">{getErrorMessage(usuariosQuery.error)}</p>
          </div>
        ) : usuariosQuery.isLoading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
          </div>
        ) : !usuariosQuery.data || usuariosQuery.data.items.length === 0 ? (
          <EmptyState
            className="border-0 py-12"
            title="No se encontraron usuarios"
            description="Ajusta los filtros de búsqueda o selecciona otra área orgánica."
          />
        ) : (
          <>
            <div className="w-full overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Usuario y DNI
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Cargo y Correo
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Rol
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Áreas Asignadas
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
                  {usuariosQuery.data.items.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {u.nombres} {u.apellidos}
                          </p>
                          <p className="text-[11px] text-slate-500">DNI {u.dni}</p>
                        </td>

                        <td className="max-w-[200px] px-4 py-3">
                          <p className="truncate font-medium text-slate-800">
                            {u.cargo || 'Sin cargo especificado'}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">{u.correo}</p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <RolBadge codigo={u.rol.codigo} nombre={u.rol.nombre} />
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1 max-w-[240px]">
                            {u.departamentos.length === 0 ? (
                              <span className="text-[11px] text-slate-400">Sin áreas</span>
                            ) : (
                              u.departamentos.map((d) => (
                                <Badge
                                  key={d.id}
                                  variant={getDepartamentoVariant(d.id)}
                                  className="text-[11px] px-2 py-0.5"
                                >
                                  {d.esJefeArea && (
                                    <Star className="h-2.5 w-2.5 fill-current" />
                                  )}
                                  {d.nombre}
                                </Badge>
                              ))
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <Badge variant={u.activo ? 'emerald' : 'slate'}>
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </Badge>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <PermissionGate permission="usuarios.editar">
                              <button
                                type="button"
                                title="Editar usuario"
                                onClick={() => {
                                  setEditingUser(u);
                                  setUserModalOpen(true);
                                }}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#1D4ED8]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            </PermissionGate>

                            <PermissionGate permission="usuarios.desactivar">
                              <button
                                type="button"
                                title="Revocar sesiones activas"
                                disabled={revocarMutation.isPending}
                                onClick={() => handleRevocar(u)}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                title={
                                  isSelf
                                    ? 'No puedes desactivar tu propia cuenta'
                                    : 'Desactivar / Eliminar usuario'
                                }
                                disabled={isSelf || eliminarMutation.isPending}
                                onClick={() => handleEliminar(u)}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                <Ban className="h-3.5 w-3.5" />
                              </button>
                            </PermissionGate>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={usuariosQuery.data.meta.page}
              totalPages={usuariosQuery.data.meta.totalPages}
              total={usuariosQuery.data.meta.total}
              limit={usuariosQuery.data.meta.limit}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      <UserFormModal
        open={userModalOpen}
        onClose={() => {
          setUserModalOpen(false);
          setEditingUser(null);
        }}
        usuario={editingUser}
        roles={rolesQuery.data ?? []}
        departamentos={deptosListQuery.data ?? []}
      />

      <DepartamentoFormModal
        open={newDeptModalOpen}
        onClose={() => setNewDeptModalOpen(false)}
        departamento={null}
        allDepartamentos={deptosListQuery.data ?? []}
      />
    </div>
  );
}
