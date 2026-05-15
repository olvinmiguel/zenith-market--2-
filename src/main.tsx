import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import RootLayout from './pages/layout';
import HomePage from './pages/page';
import './pages/globals.css';

// Admin Pages
import AdminLayout from './pages/admin/layout';
import AdminDashboard from './pages/admin/page';
import AdminProductos from './pages/admin/productos/page';
import AdminPedidos from './pages/admin/pedidos/page';
import AdminUsuarios from './pages/admin/usuarios/page';
import AdminConfiguracion from './pages/admin/configuracion/page';

// Auth Pages
import LoginPage from './pages/auth/login/page';
import RegisterPage from './pages/auth/register/page';

// User Pages
import ProductDetailPage from './pages/productos/[id]/page';
import CartPage from './pages/carrito/page';
import CheckoutPage from './pages/checkout/page';
import PedidosPage from './pages/pedidos/page';
import PedidoDetailPage from './pages/pedidos/[id]/page';
import ProfilePage from './pages/perfil/page';

import { useStore } from './lib/store';

import { ThemeProvider } from './components/theme-provider';
import { Toaster } from './components/ui/sonner';

const App = () => {
  const { checkSession } = useStore();

  React.useEffect(() => {
    checkSession();
  }, [checkSession]);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="tienda-theme">
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<RootLayout><HomePage /></RootLayout>} />
          <Route path="/auth/login" element={<RootLayout><LoginPage /></RootLayout>} />
          <Route path="/auth/register" element={<RootLayout><RegisterPage /></RootLayout>} />
          
          {/* Shop Routes */}
          <Route path="/productos/:id" element={<RootLayout><ProductDetailPage /></RootLayout>} />
          <Route path="/carrito" element={<RootLayout><CartPage /></RootLayout>} />
          <Route path="/checkout" element={<RootLayout><CheckoutPage /></RootLayout>} />
          <Route path="/pedidos" element={<RootLayout><PedidosPage /></RootLayout>} />
          <Route path="/pedidos/:id" element={<RootLayout><PedidoDetailPage /></RootLayout>} />
          <Route path="/perfil" element={<RootLayout><ProfilePage /></RootLayout>} />

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="productos" element={<AdminProductos />} />
            <Route path="pedidos" element={<AdminPedidos />} />
            <Route path="usuarios" element={<AdminUsuarios />} />
            <Route path="configuracion" element={<AdminConfiguracion />} />
          </Route>
        </Routes>
      </Router>
      <Toaster position="top-center" richColors />
    </ThemeProvider>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
