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
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { EscudoMarcona } from '@/components/ui/EscudoMarcona';
import { useAuth } from '@/features/auth/AuthContext';
import { getInitials } from '@/utils/format';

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

  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.search]);

  async function handleLogout() {
    await logout();
    toast.success('Sesión cerrada correctamente');
    navigate('/login', { replace: true });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F294A] text-white">
      {/* Cabecera Institucional */}
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-950/50 p-1 ring-1 ring-white/15">
          <EscudoMarcona className="h-8 w-8" />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-bold tracking-tight text-white">
            MDM Archivo Digital
          </p>
          <p className="truncate text-[11px] text-blue-200/80">Gestión Documental</p>
        </div>
      </div>

      {/* Navegación lateral */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menú principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/12 text-white ring-1 ring-white/15 shadow-xs'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-300' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bloque inferior de usuario autenticado + Cerrar Sesión */}
      {user && (
        <div className="border-t border-white/10 bg-[#0B1F3A]/60 p-3.5">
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
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-rose-500/20 hover:border-rose-400/30 hover:text-white transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar Sesión
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      {/* Sidebar fijo Desktop (260px) */}
      <aside className="hidden w-[260px] shrink-0 lg:block">{sidebarContent}</aside>

      {/* Drawer móvil */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[260px] max-w-[80vw] shrink-0 shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Cerrar menú"
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Columna principal */}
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

        {/* Área de contenido principal */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
