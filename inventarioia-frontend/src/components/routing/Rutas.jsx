import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Spinner from '../ui/Spinner';

function PantallaCarga() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <Spinner size={32} label="Cargando tu sesión" />
    </div>
  );
}

/** Solo usuarios con sesión (HU-03: sin sesión se exige autenticarse). */
export function RutaPrivada() {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <PantallaCarga />;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  return <Outlet />;
}

/** Login y registro: si ya hay sesión, se envía al panel. */
export function RutaPublica() {
  const { usuario, cargando } = useAuth();
  if (cargando) return <PantallaCarga />;
  if (usuario) return <Navigate to="/app" replace />;
  return <Outlet />;
}
