import { Link } from 'react-router-dom';
import './Button.css';

/**
 * Botón reutilizable.
 * - `to`   → navega con React Router (rutas internas).
 * - `href` → enlace normal (anclas o sitios externos).
 * - sin ninguno → <button>.
 * Variantes: primary | secondary | ghost | light. Tamaños: md | lg | sm.
 */
export default function Button({
  to,
  href,
  variant = 'primary',
  size = 'md',
  block = false,
  className = '',
  children,
  ...rest
}) {
  const classes = ['btn', `btn--${variant}`, `btn--${size}`, block && 'btn--block', className]
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
