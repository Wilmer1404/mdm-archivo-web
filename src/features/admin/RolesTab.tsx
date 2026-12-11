import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Lock, Save, ShieldCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { RolBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/auth/AuthContext';
import type { PermisoResponse } from '@/types/api.types';
import { adminApi } from './api';

export function RolesTab() {
  const queryClient = useQueryClient();
  const { user, hasPermission, refreshUser } = useAuth();
  const isAdmin = user?.rol.codigo === 'ADMIN';

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [selectedPermisoIds, setSelectedPermisoIds] = useState<number[]>([]);

  const rolesQuery = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => adminApi.listarRoles(),
    enabled: hasPermission('usuarios.ver'),
  });

  const permisosQuery = useQuery({
    queryKey: ['admin', 'permisos'],
    queryFn: () => adminApi.listarPermisos(),
    enabled: hasPermission('usuarios.ver'),
  });

  const roles = rolesQuery.data ?? [];
  const permisos = permisosQuery.data ?? [];

  useEffect(() => {
    if (roles.length > 0 && selectedRoleId === null) {
      setSelectedRoleId(roles[0]!.id);
    }
  }, [roles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );

  useEffect(() => {
    if (!selectedRole) return;
    setSelectedPermisoIds(selectedRole.permisos.map((p) => p.id));
  }, [selectedRole]);

  const permisosPorModulo = useMemo(() => {
    const groups = new Map<string, PermisoResponse[]>();
    for (const p of permisos) {
      const list = groups.get(p.modulo) ?? [];
      list.push(p);
      groups.set(p.modulo, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [permisos]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!selectedRole) throw new Error('Selecciona un rol.');
      return adminApi.actualizarPermisosRol(selectedRole.id, selectedPermisoIds);
    },
    onSuccess: (updated) => {
      toast.success(`Matriz RBAC del rol ${updated.codigo} guardada correctamente`);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
      if (user?.rol.id === updated.id) {
        void refreshUser();
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });

  function togglePermiso(id: number) {
    if (!isAdmin) return;
    setSelectedPermisoIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleModuleAll(modulePermisos: PermisoResponse[]) {
    if (!isAdmin) return;
    const ids = modulePermisos.map((p) => p.id);
    const allChecked = ids.every((id) => selectedPermisoIds.includes(id));
    if (allChecked) {
      setSelectedPermisoIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedPermisoIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  }

  const hasChanges = useMemo(() => {
    if (!selectedRole) return false;
    const orig = new Set(selectedRole.permisos.map((p) => p.id));
    if (orig.size !== selectedPermisoIds.length) return true;
    return selectedPermisoIds.some((id) => !orig.has(id));
  }, [selectedRole, selectedPermisoIds]);

  if (!hasPermission('usuarios.ver')) {
    return (
      <EmptyState
        title="Acceso restringido"
        description="No cuentas con permisos para consultar la matriz RBAC."
      />
    );
  }

  if (rolesQuery.isLoading || permisosQuery.isLoading) {
    return (
      <div className="flex justify-center py-14">
        <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
      {/* Lista de los 5 roles */}
      <aside className="w-full shrink-0 space-y-2.5 xl:w-[310px]">
        {roles.map((role) => {
          const active = role.id === selectedRoleId;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => setSelectedRoleId(role.id)}
              className={`w-full rounded-xl border p-4 text-left transition-all ${
                active
                  ? 'border-[#1D4ED8] bg-blue-50/40 ring-1 ring-[#1D4ED8]/30 shadow-2xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <RolBadge codigo={role.codigo} nombre={role.nombre} />
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Users className="h-3.5 w-3.5" />
                  {role.totalUsuarios} {role.totalUsuarios === 1 ? 'usuario' : 'usuarios'}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">{role.nombre}</p>
              {role.descripcion && (
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">{role.descripcion}</p>
              )}
              <p className="mt-2 text-[11px] font-semibold text-[#1D4ED8]">
                {role.permisos.length} permisos asignados
              </p>
            </button>
          );
        })}
      </aside>

      {/* Matriz de permisos por módulo */}
      <section className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        {!selectedRole ? (
          <EmptyState
            className="border-0 py-10"
            title="Selecciona un rol"
            description="Elige un rol del panel izquierdo para gestionar sus permisos por módulo."
          />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" />
                  <h2 className="text-base font-bold text-slate-900">
                    Matriz de Permisos — {selectedRole.nombre}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedPermisoIds.length} de {permisos.length} permisos seleccionados
                </p>
              </div>

              {isAdmin ? (
                <button
                  type="button"
                  disabled={!hasChanges || saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Guardar Permisos
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                  <Lock className="h-3.5 w-3.5" />
                  Solo lectura (requiere rol ADMIN)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {permisosPorModulo.map(([modulo, modPermisos]) => {
                const allChecked = modPermisos.every((p) => selectedPermisoIds.includes(p.id));
                return (
                  <div
                    key={modulo}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        {modulo}
                      </h3>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => toggleModuleAll(modPermisos)}
                          className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                        >
                          {allChecked ? 'Desmarcar todo' : 'Marcar todo'}
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {modPermisos.map((perm) => {
                        const checked = selectedPermisoIds.includes(perm.id);
                        return (
                          <label
                            key={perm.id}
                            className={`flex items-start gap-2.5 text-xs ${
                              isAdmin ? 'cursor-pointer' : 'cursor-default opacity-80'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!isAdmin}
                              onChange={() => togglePermiso(perm.id)}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800">{perm.codigo}</p>
                              {perm.descripcion && (
                                <p className="text-[11px] text-slate-500">{perm.descripcion}</p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
