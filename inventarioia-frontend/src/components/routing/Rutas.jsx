import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { esAdmin } from '../../config';
import Spinner from '../ui/Spinner';

function PantallaCarga() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <Spinner size={32} label="Cargando tu sesión" />
    </div>
  );
}

/** Ruta de inicio según el tipo de cuenta: administración o panel del cliente. */
export const inicioDe = (usuario) => (esAdmin(usuario?.email) ? '/admin' : '/app');

/**
 * Panel del cliente: exige sesión (HU-03).
 * Las cuentas de administración no usan el panel del cliente: se envían a /admin.
 */
export function RutaPrivada() {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <PantallaCarga />;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (esAdmin(usuario.email)) return <Navigate to="/admin" replace />;
  return <Outlet />;
}

/**
 * Panel de administración (HU-23): exige sesión y una cuenta de administración.
 * El permiso real lo valida el backend (ADMIN_EMAILS o custom claim admin);
 * esta comprobación solo decide qué vista se muestra.
 */
export function RutaAdmin() {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <PantallaCarga />;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (!esAdmin(usuario.email)) return <Navigate to="/app" replace />;
  return <Outlet />;
}

/** Login y registro: si ya hay sesión, se envía al panel que corresponde. */
export function RutaPublica() {
  const { usuario, cargando } = useAuth();
  if (cargando) return <PantallaCarga />;
  if (usuario) return <Navigate to={inicioDe(usuario)} replace />;
  return <Outlet />;
}
