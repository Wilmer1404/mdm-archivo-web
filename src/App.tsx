import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { ConfiguracionPage } from '@/features/admin/ConfiguracionPage';
import { AuditoriaOcrPage } from '@/features/auditoria/AuditoriaOcrPage';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { BusquedaPage } from '@/features/busqueda/BusquedaPage';
import { DerivacionesPage } from '@/features/derivaciones/DerivacionesPage';
import { ExpedienteDetailPage } from '@/features/expedientes/ExpedienteDetailPage';
import { ExpedientesPage } from '@/features/expedientes/ExpedientesPage';
import { InicioPage } from '@/features/inicio/InicioPage';
import { LotesPage } from '@/features/lotes/LotesPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<Navigate to="/inicio" replace />} />
                <Route path="/inicio" element={<InicioPage />} />
                <Route path="/expedientes" element={<ExpedientesPage />} />
                <Route path="/expedientes/:id" element={<ExpedienteDetailPage />} />
                <Route path="/busqueda" element={<BusquedaPage />} />
                <Route path="/lotes" element={<LotesPage />} />
                <Route path="/derivaciones" element={<DerivacionesPage />} />
                <Route
                  path="/departamentos"
                  element={<ConfiguracionPage defaultTab="departamentos" />}
                />
                <Route path="/auditoria" element={<AuditoriaOcrPage />} />
                <Route
                  path="/configuracion"
                  element={<ConfiguracionPage defaultTab="usuarios" />}
                />
                <Route path="*" element={<Navigate to="/inicio" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>

        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            duration: 4000,
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
