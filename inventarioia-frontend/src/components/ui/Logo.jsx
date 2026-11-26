import { Link } from 'react-router-dom';
import './Logo.css';

export default function Logo({ inverted = false }) {
  return (
    <Link to="/" className={`logo ${inverted ? 'logo--inverted' : ''}`} aria-label="InventarioIA, ir al inicio">
      <svg className="logo__mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <path d="M9 10h14M9 16h9M9 22h11" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="23.5" cy="16" r="2.2" fill="#bbf7d0" />
      </svg>
      <span className="logo__text">
        Inventario<strong>IA</strong>
      </span>
    </Link>
  );
}
