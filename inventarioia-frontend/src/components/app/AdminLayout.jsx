import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import { useAuth } from '../../context/AuthContext';
import './AppLayout.css';
import './AdminLayout.css';

/** Menú de la cuenta de administración: no incluye las funciones del cliente. */
const enlaces = [
  { to: '/admin', label: 'Resumen', icon: 'home', end: true },
  { to: '/admin/usuarios', label: 'Usuarios', icon: 'user' },
  { to: '/admin/consumo', label: 'Consumo de IA', icon: 'sparkles' },
  { to: '/admin/soporte', label: 'Soporte', icon: 'alert' },
  { to: '/admin/auditoria', label: 'Auditoría', icon: 'history' },
];

function LateralAdmin({ onNavegar }) {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const salir = async () => {
    await cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <div className="lateral">
      <div className="lateral__logo">
        <Logo inverted />
        <span className="admin-badge">Administración</span>
      </div>

      <nav className="lateral__nav" aria-label="Administración">
        {enlaces.map((e) => (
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
        <div className="lateral__user">
          <div className="lateral__avatar admin-avatar" aria-hidden="true">
            <Icon name="shield" size={18} />
          </div>
          <div className="lateral__user-info">
            <strong>Administrador</strong>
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

/** Estructura del panel de administración (HU-23), separada del panel del cliente. */
export default function AdminLayout() {
  const [abierto, setAbierto] = useState(false);
  const location = useLocation();

  useEffect(() => setAbierto(false), [location.pathname]);

  return (
    <div className="app app--admin">
      <aside className="app__aside">
        <LateralAdmin />
      </aside>

      <header className="app__topbar">
        <Logo />
        <button className="app__menu-btn" onClick={() => setAbierto(true)} aria-label="Abrir menú" aria-expanded={abierto}>
          <Icon name="menu" />
        </button>
      </header>

      {abierto && (
        <div className="app__drawer" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="app__drawer-panel">
            <button className="app__drawer-close" onClick={() => setAbierto(false)} aria-label="Cerrar menú">
              <Icon name="close" />
            </button>
            <LateralAdmin onNavegar={() => setAbierto(false)} />
          </div>
          <button className="app__drawer-fondo" onClick={() => setAbierto(false)} aria-label="Cerrar menú" />
        </div>
      )}

      <main className="app__main">
        <div className="app__content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
