import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Pix from './pages/Pix';
import Boletos from './pages/Boletos';
import Gastos from './pages/Gastos';
import Lembretes from './pages/Lembretes';
import Carteira from './pages/Carteira';
import Organizacao from './pages/Organizacao';
import Pagamentos from './pages/Pagamentos';
import Educacao from './pages/Educacao';
import Negocios from './pages/Negocios';
import PortalCliente from './pages/PortalCliente';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/pix" element={<Pix />} />
        <Route path="/boletos" element={<Boletos />} />
        <Route path="/gastos" element={<Gastos />} />
        <Route path="/lembretes" element={<Lembretes />} />
        <Route path="/carteira" element={<Carteira />} />
        <Route path="/organizacao" element={<Organizacao />} />
        <Route path="/pagamentos" element={<Pagamentos />} />
        <Route path="/educacao" element={<Educacao />} />
        <Route path="/negocios" element={<Negocios />} />
        <Route path="/portal-cliente" element={<PortalCliente />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App