import { Routes, Route, Navigate } from 'react-router-dom';
import ScrollToTop from './components/layout/ScrollToTop';
import { RutaPrivada, RutaPublica, RutaAdmin } from './components/routing/Rutas';
import AppLayout from './components/app/AppLayout';
import AdminLayout from './components/app/AdminLayout';
import Landing from './pages/Landing/Landing';
import Proximamente from './pages/Proximamente';
import Privacidad from './pages/Privacidad';
import Login from './pages/auth/Login';
import Registro from './pages/auth/Registro';
import Recuperar from './pages/auth/Recuperar';
import Panel from './pages/app/Panel';
import CargarProductos from './pages/app/CargarProductos';
import DetalleLote from './pages/app/DetalleLote';
import Historial from './pages/app/Historial';
import MiPlan from './pages/app/MiPlan';
import FichaIndividual from './pages/app/FichaIndividual';
import Productos from './pages/app/Productos';
import MiCuenta from './pages/app/MiCuenta';
import Admin from './pages/app/Admin';
import Terminos from './pages/Terminos';
import Resumen from './pages/admin/Resumen';
import Usuarios from './pages/admin/Usuarios';
import Soporte from './pages/admin/Soporte';
import Auditoria from './pages/admin/Auditoria';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Sitio público */}
        <Route path="/" element={<Landing />} />
        <Route path="/privacidad" element={<Privacidad />} />
        <Route path="/terminos" element={<Terminos />} />

        {/* Cuenta (HU-01 a HU-04): solo sin sesión */}
        <Route element={<RutaPublica />}>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/recuperar" element={<Recuperar />} />
        </Route>

        {/* Panel privado: exige sesión (HU-03) */}
        <Route element={<RutaPrivada />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Panel />} />
            <Route path="cargar" element={<CargarProductos />} />
            <Route path="lotes/:id" element={<DetalleLote />} />
            <Route path="historial" element={<Historial />} />
            <Route path="plan" element={<MiPlan />} />
            <Route path="ficha" element={<FichaIndividual />} />
            <Route path="productos" element={<Productos />} />
            <Route path="cuenta" element={<MiCuenta />} />
            <Route path="admin" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        {/* Panel de administración (HU-23): cuenta y vista separadas del cliente */}
        <Route element={<RutaAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Resumen />} />
            <Route path="usuarios" element={<Usuarios />} />
            <Route path="consumo" element={<Admin />} />
            <Route path="soporte" element={<Soporte />} />
            <Route path="auditoria" element={<Auditoria />} />
          </Route>
        </Route>

        <Route path="*" element={<Proximamente title="Página no encontrada" />} />
      </Routes>
    </>
  );
}
