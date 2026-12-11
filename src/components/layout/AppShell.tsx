import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Building2,
  FolderKanban,
  FolderUp,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { EscudoMarcona } from '@/components/ui/EscudoMarcona';
import { useAuth } from '@/features/auth/AuthContext';
import { getInitials } from '@/utils/format';

const SIDEBAR_COLLAPSED_KEY = 'mdm_sidebar_collapsed';

function readInitialCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: typeof Home;
  end?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'inicio', label: 'Inicio', to: '/inicio', icon: Home, end: true },
  { id: 'busqueda', label: 'Búsqueda Inteligente', to: '/busqueda', icon: Search },
  { id: 'expedientes', label: 'Expedientes', to: '/expedientes', icon: FolderKanban },
  { id: 'lotes', label: 'Carga Masiva / Lotes', to: '/lotes', icon: FolderUp },
  { id: 'derivaciones', label: 'Derivaciones', to: '/derivaciones', icon: ArrowLeftRight },
  { id: 'departamentos', label: 'Departamentos', to: '/departamentos', icon: Building2 },
  { id: 'auditoria', label: 'Auditoría', to: '/auditoria', icon: ShieldCheck },
  { id: 'configuracion', label: 'Configuración', to: '/configuracion', icon: Settings },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(readInitialCollapsed);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.search]);

  function toggleSidebarCollapse() {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignorar si localStorage no está disponible
      }
      return next;
    });
  }

  async function handleLogout() {
    await logout();
    toast.success('Sesión cerrada correctamente');
    navigate('/login', { replace: true });
  }

  const userSummaryTooltip = user
    ? [
        `${user.nombres} ${user.apellidos}`,
        user.cargo ?? user.rol.nombre,
        user.departamentos.length > 0
          ? user.departamentos.map((d) => d.sigla).join(', ')
          : 'Alcance global',
      ].join(' · ')
    : '';

  function renderSidebarBody(collapsed: boolean) {
    return (
      <div className="flex h-full flex-col bg-[#0F294A] text-white">
        {/* Cabecera Institucional */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-4'
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-950/50 p-1 ring-1 ring-white/15">
            <EscudoMarcona className="h-8 w-8" />
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-bold tracking-tight text-white">
                MDM Archivo Digital
              </p>
              <p className="truncate text-[11px] text-blue-200/80">Gestión Documental</p>
            </div>
          )}
        </div>

        {/* Navegación lateral */}
        <nav
          className={`flex-1 space-y-1 px-2.5 py-4 ${
            collapsed ? 'overflow-visible' : 'overflow-y-auto'
          }`}
          aria-label="Menú principal"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.end}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                className={({ isActive }) =>
                  `group relative flex items-center rounded-lg py-2.5 text-sm font-medium transition-colors ${
                    collapsed ? 'justify-center px-0' : 'gap-3 px-3'
                  } ${
                    isActive
                      ? 'bg-white/12 text-white ring-1 ring-white/15 shadow-xs'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        isActive ? 'text-blue-300' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}

                    {/* Tooltip flotante limpio a la derecha en modo solo-íconos */}
                    {collapsed && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover:opacity-100"
                      >
                        {item.label}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bloque inferior de usuario autenticado + Cerrar Sesión */}
        {user && (
          <div
            className={`shrink-0 border-t border-white/10 bg-[#0B1F3A]/60 ${
              collapsed ? 'flex flex-col items-center gap-2.5 px-2 py-3' : 'p-3.5'
            }`}
          >
            {collapsed ? (
              <>
                <div
                  title={userSummaryTooltip}
                  className="group relative flex h-9 w-9 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold text-white ring-2 ring-white/15 cursor-default"
                >
                  {getInitials(user.nombres, user.apellidos)}
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-left text-xs text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover:opacity-100"
                  >
                    <span className="block font-semibold">
                      {user.nombres} {user.apellidos}
                    </span>
                    <span className="block text-[11px] text-slate-300">
                      {user.cargo || user.rol.nombre}
                    </span>
                    {user.departamentos.length > 0 && (
                      <span className="block text-[10px] text-blue-300">
                        {user.departamentos.map((d) => d.sigla).join(', ')}
                      </span>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  title="Cerrar Sesión"
                  aria-label="Cerrar Sesión"
                  className="group relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:border-rose-400/30 hover:bg-rose-500/20 hover:text-white transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover:opacity-100"
                  >
                    Cerrar Sesión
                  </span>
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold text-white ring-2 ring-white/15">
                    {getInitials(user.nombres, user.apellidos)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">
                      {user.nombres} {user.apellidos}
                    </p>
                    <p className="truncate text-[11px] text-blue-200/80">
                      {user.rol.nombre}
                      {user.departamentos[0] ? ` · ${user.departamentos[0].sigla}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-rose-400/30 hover:bg-rose-500/20 hover:text-white transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cerrar Sesión
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-screen w-full overflow-hidden bg-slate-50">
      {/* Sidebar Desktop colapsable manualmente (256px <-> 72px) */}
      <aside
        className={`relative z-20 hidden shrink-0 transition-[width] duration-200 ease-in-out lg:block ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarBody(isCollapsed)}

        {/* Botón manual de Contraer / Expandir montado en la línea divisoria */}
        <button
          type="button"
          onClick={toggleSidebarCollapse}
          aria-label={isCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
          title={isCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
          className="absolute -right-3.5 top-5 z-30 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-200 transition-colors"
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-3.5 w-3.5" />
          ) : (
            <PanelLeftClose className="h-3.5 w-3.5" />
          )}
        </button>
      </aside>

      {/* Drawer móvil (< lg) siempre con texto completo */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shrink-0 shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Cerrar menú"
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarBody(false)}
          </aside>
        </div>
      )}

      {/* Columna principal flexible */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Barra mínima solo en móvil para abrir el menú hamburguesa */}
        <div className="flex h-12 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">MDM Archivo Digital</span>
        </div>

        {/* Área de contenido principal: ocupa el 100 % del ancho liberado */}
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
