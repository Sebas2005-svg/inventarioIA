import { Link } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import { navLinks } from '../../data/landing';
import './Footer.css';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo inverted />
          <p>
            Fichas de producto profesionales para microempresas y pymes chilenas, generadas con
            inteligencia artificial a partir de tu propia planilla.
          </p>
        </div>

        <div className="footer__col">
          <h4>Producto</h4>
          <ul>
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer__col">
          <h4>Cuenta</h4>
          <ul>
            <li>
              <Link to="/registro">Crear cuenta</Link>
            </li>
            <li>
              <Link to="/login">Iniciar sesión</Link>
            </li>
            <li>
              <Link to="/recuperar">Recuperar contraseña</Link>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4>Legal</h4>
          <ul>
            <li>
              <Link to="/privacidad">Política de privacidad</Link>
            </li>
            <li>
              <Link to="/terminos">Términos de uso</Link>
            </li>
            <li>
              <a href="mailto:contacto@inventarioia.cl" className="footer__mail">
                <Icon name="mail" size={16} /> contacto@inventarioia.cl
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="container">
        <div className="footer__bottom">
          <p>© {year} InventarioIA SpA · Santiago, Chile</p>
          <p>Proyecto de Integración TIHI63 · INACAP</p>
        </div>
      </div>
    </footer>
  );
}
