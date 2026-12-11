import { useSearchParams } from 'react-router-dom';
import { Building2, FolderCog, Shield, Users } from 'lucide-react';
import { CatalogosTab } from './CatalogosTab';
import { DepartamentosTab } from './DepartamentosTab';
import { RolesTab } from './RolesTab';
import { UsuariosTab } from './UsuariosTab';

export type ConfigTabId = 'usuarios' | 'departamentos' | 'roles' | 'catalogos';

interface ConfiguracionPageProps {
  defaultTab?: ConfigTabId;
}

const VALID_TABS: readonly ConfigTabId[] = ['usuarios', 'departamentos', 'roles', 'catalogos'];

export function ConfiguracionPage({ defaultTab = 'usuarios' }: ConfiguracionPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: ConfigTabId =
    rawTab && (VALID_TABS as readonly string[]).includes(rawTab)
      ? (rawTab as ConfigTabId)
      : defaultTab;

  function setTab(next: ConfigTabId) {
    setSearchParams({ tab: next });
  }

  return (
    <div className="mx-auto max-w-[1460px] space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Configuración: Departamentos, Usuarios y Roles (RBAC)
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Administración de estructura orgánica municipal, cuentas institucionales y control de
          acceso basado en roles
        </p>
      </div>

      {/* 4 Pestañas superiores */}
      <div className="flex flex-wrap border-b border-slate-200 gap-6">
        {(
          [
            { id: 'usuarios', label: 'Usuarios y Permisos', icon: Users },
            { id: 'departamentos', label: 'Estructura de Departamentos', icon: Building2 },
            { id: 'roles', label: 'Roles RBAC', icon: Shield },
            {
              id: 'catalogos',
              label: 'Catálogos (Tipos Documentales y Administrados)',
              icon: FolderCog,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
                active
                  ? 'border-[#1D4ED8] text-[#1D4ED8]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'usuarios' && <UsuariosTab />}
      {activeTab === 'departamentos' && <DepartamentosTab />}
      {activeTab === 'roles' && <RolesTab />}
      {activeTab === 'catalogos' && <CatalogosTab />}
    </div>
  );
}
