import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import ProgressBar from '../ui/ProgressBar';
import { useAuth } from '../../context/AuthContext';
import { UsoProvider, useUso } from '../../context/UsoContext';
import { demoMode, esAdmin, useFirebase } from '../../config';
import { numero } from '../../lib/formato';
import './AppLayout.css';

const enlaces = [
  { to: '/app', label: 'Panel', icon: 'home', end: true },
  { to: '/app/cargar', label: 'Cargar productos', icon: 'upload' },
  { to: '/app/ficha', label: 'Ficha individual', icon: 'bolt' },
  { to: '/app/historial', label: 'Historial de cargas', icon: 'history' },
  { to: '/app/productos', label: 'Mis fichas', icon: 'tag' },
  { to: '/app/plan', label: 'Mi plan', icon: 'card' },
  { to: '/app/cuenta', label: 'Mi cuenta', icon: 'user' },
];

function MedidorUso() {
  const { uso } = useUso();
  if (!uso) return <div className="medidor medidor--cargando" />;
  const pct = uso.limite ? uso.usadas / uso.limite : 0;
  const tono = pct >= 1 ? 'rojo' : pct >= 0.8 ? 'amarillo' : 'verde';
  return (
    <div className="medidor">
      <div className="medidor__head">
        <span>Plan {uso.nombrePlan}</span>
        <NavLink to="/app/plan">Cambiar</NavLink>
      </div>
      <ProgressBar valor={uso.usadas} max={uso.limite} tono={tono} label="Filas usadas este mes" />
      <p className="medidor__texto">
        <strong>{numero(uso.usadas)}</strong> de {numero(uso.limite)} filas este mes
      </p>
    </div>
  );
}

function Lateral({ onNavegar }) {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const salir = async () => {
    await cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <div className="lateral">
      <div className="lateral__logo">
        <Logo />
      </div>

      <nav className="lateral__nav" aria-label="Panel">
        {[...enlaces, ...(esAdmin(usuario?.email) ? [{ to: '/app/admin', label: 'Administración', icon: 'shield' }] : [])].map((e) => (
          <NavLink
            key={e.to}
            to={e.to}
            end={e.end}
            onClick={onNavegar}
            className={({ isActive }) => `lateral__link ${isActive ? 'is-active' : ''}`}
          >
            <Icon name={e.icon} size={20} />
            {e.label}
          </NavLink>
        ))}
      </nav>

      <div className="lateral__bottom">
        <MedidorUso />
        <div className="lateral__user">
          <div className="lateral__avatar" aria-hidden="true">
            {(usuario?.negocio || usuario?.email || '?').charAt(0).toUpperCase()}
          </div>
          <div className="lateral__user-info">
            <strong>{usuario?.negocio || 'Mi negocio'}</strong>
            <span>{usuario?.email}</span>
          </div>
        </div>
        <button className="lateral__salir" onClick={salir}>
          <Icon name="logout" size={18} />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

/** Estructura del panel privado: menú lateral (escritorio) o cajón (móvil). */
export default function AppLayout() {
  const [abierto, setAbierto] = useState(false);
  const location = useLocation();

  useEffect(() => setAbierto(false), [location.pathname]);

  return (
    <UsoProvider>
      <div className="app">
        <aside className="app__aside">
          <Lateral />
        </aside>

        <header className="app__topbar">
          <Logo />
          <button
            className="app__menu-btn"
            onClick={() => setAbierto(true)}
            aria-label="Abrir menú"
            aria-expanded={abierto}
          >
            <Icon name="menu" />
          </button>
        </header>

        {abierto && (
          <div className="app__drawer" role="dialog" aria-modal="true" aria-label="Menú">
            <div className="app__drawer-panel">
              <button className="app__drawer-close" onClick={() => setAbierto(false)} aria-label="Cerrar menú">
                <Icon name="close" />
              </button>
              <Lateral onNavegar={() => setAbierto(false)} />
            </div>
            <button className="app__drawer-fondo" onClick={() => setAbierto(false)} aria-label="Cerrar menú" />
          </div>
        )}

        <main className="app__main">
          {demoMode && (
            <div className="app__demo">
              <Icon name="info" size={16} />
              {useFirebase
                ? 'Prototipo: las cuentas son reales (Firebase), pero las cargas se guardan en este navegador y la generación con IA es simulada hasta conectar el backend.'
                : 'Modo demostración: los datos se guardan en este navegador y la generación con IA es simulada.'}
            </div>
          )}
          <div className="app__content">
            <Outlet />
          </div>
        </main>
      </div>
    </UsoProvider>
  );
}
