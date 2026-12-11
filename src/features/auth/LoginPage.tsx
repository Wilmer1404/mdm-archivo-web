import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CreditCard, Eye, EyeOff, Loader2, Lock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/api/errors';
import { EscudoMarcona } from '@/components/ui/EscudoMarcona';
import { useAuth } from './AuthContext';

const loginSchema = z.object({
  dni: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'El DNI debe contener exactamente 8 dígitos numéricos'),
  password: z
    .string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres')
    .max(128, 'La contraseña excede la longitud máxima'),
  remember: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LocationState {
  from?: { pathname: string; search?: string };
}

export function LoginPage() {
  const { isAuthenticated, isInitializing, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      dni: '',
      password: '',
      remember: true,
    },
  });

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
      </div>
    );
  }

  if (isAuthenticated) {
    const state = location.state as LocationState | null;
    const redirectTo = state?.from
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/expedientes';
    return <Navigate to={redirectTo} replace />;
  }

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const usuario = await login(values);
      toast.success(`Bienvenido, ${usuario.nombres} ${usuario.apellidos}`);
      const state = location.state as LocationState | null;
      const target = state?.from
        ? `${state.from.pathname}${state.from.search ?? ''}`
        : '/expedientes';
      navigate(target, { replace: true });
    } catch (error) {
      const message = getErrorMessage(error);
      setServerError(message);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row bg-white">
      {/* Panel izquierdo institucional (45%) */}
      <aside className="bg-marcona-grid relative flex w-full flex-col items-center justify-center px-8 py-12 text-center text-white lg:w-[45%] lg:min-h-screen lg:px-14">
        <div className="relative z-10 flex max-w-md flex-col items-center">
          <div className="mb-6 flex h-32 w-28 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/60 p-3 shadow-2xl ring-1 ring-white/10">
            <EscudoMarcona className="h-24 w-24" />
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-200/90">
            MUNICIPALIDAD DISTRITAL DE MARCONA - ICA
          </p>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl leading-tight">
            Archivo Digital
            <br />
            Institucional
          </h1>

          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
            Preservación Documental y Búsqueda Inteligente - 5 Años de Acervo Histórico
          </p>
        </div>

        <div className="mt-10 text-[11px] text-slate-400/80 lg:absolute lg:bottom-6">
          Oficina de Tecnologías de la Información &bull; Archivo Central MDM
        </div>
      </aside>

      {/* Panel derecho de acceso (55%) */}
      <main className="flex flex-1 items-center justify-center bg-white px-6 py-12 lg:w-[55%]">
        <div className="w-full max-w-[420px] rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold text-[#1D4ED8]">
            Sistema de Gestión Documental
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            Iniciar Sesión
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Ingresa con tus credenciales institucionales
          </p>

          {serverError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="dni"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                DNI
              </label>
              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="dni"
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  autoComplete="username"
                  placeholder="Ingresa tus 8 dígitos"
                  {...register('dni')}
                  className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                    errors.dni
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-[#1D4ED8] focus:ring-blue-100'
                  }`}
                />
              </div>
              {errors.dni && (
                <p className="mt-1 text-xs text-rose-600">{errors.dni.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Ingresa tu contraseña"
                  {...register('password')}
                  className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                    errors.password
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-[#1D4ED8] focus:ring-blue-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none">
                <input
                  type="checkbox"
                  {...register('remember')}
                  className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                Recordar sesión en este equipo
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verificando credenciales...
                </>
              ) : (
                'Ingresar al Sistema'
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
