import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  Building2,
  FolderKanban,
  FolderUp,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { EscudoMarcona } from '@/components/ui/EscudoMarcona';
import { useAuth } from '@/features/auth/AuthContext';
import { PermissionGate } from '@/features/auth/PermissionGate';
import { NewExpedienteModal } from '@/features/expedientes/NewExpedienteModal';
import { useExpedientesKpi } from '@/features/expedientes/hooks';
import { getInitials } from '@/utils/format';

interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: typeof Home;
  matchExact?: boolean;
  matchPrefix?: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'inicio', label: 'Inicio', to: '/expedientes', icon: Home, matchExact: false },
  {
    id: 'busqueda',
    label: 'Búsqueda Inteligente',
    to: '/busqueda',
    icon: Search,
    matchPrefix: '/busqueda',
  },
  {
    id: 'expedientes',
    label: 'Expedientes',
    to: '/expedientes',
    icon: FolderKanban,
    matchPrefix: '/expedientes',
  },
  {
    id: 'lotes',
    label: 'Carga Masiva / Lotes',
    to: '/lotes',
    icon: FolderUp,
    matchPrefix: '/lotes',
  },
  {
    id: 'derivaciones',
    label: 'Derivaciones',
    to: '/derivaciones',
    icon: ArrowLeftRight,
    matchPrefix: '/derivaciones',
  },
  {
    id: 'departamentos',
    label: 'Departamentos',
    to: '/departamentos',
    icon: Building2,
    matchPrefix: '/departamentos',
  },
  {
    id: 'auditoria',
    label: 'Auditoría',
    to: '/auditoria',
    icon: ShieldCheck,
    matchPrefix: '/auditoria',
  },
  {
    id: 'configuracion',
    label: 'Configuración',
    to: '/configuracion',
    icon: Settings,
    matchPrefix: '/configuracion',
  },
];

export function AppShell() {
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [globalQuery, setGlobalQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newExpOpen, setNewExpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { data: kpi } = useExpedientesKpi(hasPermission('expedientes.ver'));

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
  }, [location.pathname, location.search]);

  function handleGlobalSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = globalQuery.trim();
    if (trimmed.length < 2) {
      toast.info('Ingresa al menos 2 caracteres para buscar en el repositorio.');
      return;
    }
    navigate(`/busqueda?q=${encodeURIComponent(trimmed)}`);
  }

  async function handleLogout() {
    await logout();
    toast.success('Sesión cerrada correctamente');
    navigate('/login', { replace: true });
  }

  function isNavActive(item: NavItem): boolean {
    // Evitar doble activo entre "Inicio" y "Expedientes" cuando ambos apuntan a /expedientes
    if (item.id === 'inicio') return false;
    if (item.matchPrefix) {
      return (
        location.pathname === item.matchPrefix ||
        location.pathname.startsWith(`${item.matchPrefix}/`)
      );
    }
    return location.pathname === item.to;
  }

  const pendingOcrCount = kpi?.documentosPendientesOProcesando ?? 0;
  const errorOcrCount = kpi?.documentosErrorOcr ?? 0;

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
          const active = isNavActive(item);
          return (
            <Link
              key={item.id}
              to={item.to}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-white/12 text-white ring-1 ring-white/15 shadow-xs'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-blue-300' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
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
        {/* Topbar blanco (64px) */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form
              onSubmit={handleGlobalSearch}
              className="relative w-full max-w-2xl"
              role="search"
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Buscar por código de expediente, DNI, asunto o contenido dentro de documentos (OCR)..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PermissionGate permission="expedientes.crear">
              <button
                type="button"
                onClick={() => setNewExpOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#1E40AF] transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Nuevo Expediente</span>
              </button>
            </PermissionGate>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notificaciones del sistema"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <Bell className="h-4 w-4" />
                {(pendingOcrCount > 0 || errorOcrCount > 0) && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-30 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Estado del Repositorio
                    </h3>
                    <span className="text-[11px] text-slate-400">Tiempo real</span>
                  </div>
                  <div className="mt-3 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                      <span className="text-slate-600">Documentos en cola OCR</span>
                      <span className="font-semibold text-amber-700">{pendingOcrCount}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                      <span className="text-slate-600">Documentos con error OCR</span>
                      <span
                        className={`font-semibold ${
                          errorOcrCount > 0 ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {errorOcrCount}
                      </span>
                    </div>
                    <p className="pt-1 text-[11px] text-slate-500">
                      Áreas asignadas:{' '}
                      {user?.departamentos.map((d) => d.sigla).join(', ') || 'Alcance global'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Área de contenido principal */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* Modal global Nuevo Expediente */}
      <NewExpedienteModal
        open={newExpOpen}
        onClose={() => setNewExpOpen(false)}
        onCreated={(created) => {
          if (location.pathname !== '/expedientes') {
            navigate(`/expedientes/${created.id}`);
          }
        }}
      />
    </div>
  );
}
