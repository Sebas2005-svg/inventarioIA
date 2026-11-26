import { useEffect, useState } from 'react';
import Logo from '../ui/Logo';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import { navLinks } from '../../data/landing';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { usuario } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Evita el scroll del fondo con el menú móvil abierto
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <Logo />

        <nav className="navbar__links" aria-label="Principal">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="navbar__actions">
          {usuario ? (
            <Button to="/app" size="sm">
              Ir a mi panel
            </Button>
          ) : (
            <>
              <Button to="/login" variant="ghost" size="sm">
                Iniciar sesión
              </Button>
              <Button to="/registro" size="sm">
                Crear cuenta
              </Button>
            </>
          )}
        </div>

        <button
          className="navbar__toggle"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          aria-controls="menu-movil"
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>
      </div>

      <div id="menu-movil" className={`navbar__mobile ${open ? 'is-open' : ''}`} hidden={!open}>
        <nav aria-label="Menú móvil">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} onClick={close}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="navbar__mobile-actions">
          {usuario ? (
            <Button to="/app" size="lg" block onClick={close}>
              Ir a mi panel
            </Button>
          ) : (
            <>
              <Button to="/registro" size="lg" block onClick={close}>
                Crear cuenta gratis
              </Button>
              <Button to="/login" variant="secondary" size="lg" block onClick={close}>
                Iniciar sesión
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
