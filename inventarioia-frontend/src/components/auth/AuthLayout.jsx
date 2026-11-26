import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import Alert from '../ui/Alert';
import { useFirebase } from '../../config';
import './AuthLayout.css';

const puntos = [
  'Sube tu planilla .xlsx o .csv tal como la tienes.',
  'Recibe título SEO, descripción y etiquetas por producto.',
  '30 productos gratis cada mes, sin tarjeta.',
];

/** Estructura común de las pantallas de inicio de sesión, registro y recuperación. */
export default function AuthLayout({ titulo, subtitulo, children, pie }) {
  return (
    <div className="auth">
      <main className="auth__main">
        <div className="auth__top">
          <Logo />
        </div>

        <div className="auth__card">
          <h1 className="auth__title">{titulo}</h1>
          {subtitulo && <p className="auth__subtitle">{subtitulo}</p>}

          {!useFirebase && (
            <Alert tipo="info" className="auth__demo">
              <strong>Modo demostración:</strong> la cuenta se guarda solo en este navegador. Se conectará a
              Firebase cuando el proyecto esté configurado.
            </Alert>
          )}

          {children}
        </div>

        {pie && <div className="auth__foot">{pie}</div>}
      </main>

      <aside className="auth__aside" aria-hidden="true">
        <div className="auth__aside-inner">
          <p className="auth__quote">Dedica tu tiempo a vender, no a redactar fichas.</p>
          <ul className="auth__list">
            {puntos.map((p) => (
              <li key={p}>
                <span className="auth__check">
                  <Icon name="check" size={16} strokeWidth={2.5} />
                </span>
                {p}
              </li>
            ))}
          </ul>

          <div className="auth__sample">
            <span className="auth__sample-label">Título SEO generado</span>
            <p>Polerón Oversize de Algodón con Capucha · Unisex S a XL</p>
            <div className="auth__tags">
              <span>polerón oversize</span>
              <span>ropa urbana</span>
              <span>unisex</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
