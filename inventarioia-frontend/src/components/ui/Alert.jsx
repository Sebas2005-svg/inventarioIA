import Icon from './Icon';
import './ui.css';

const iconos = { error: 'alert', exito: 'check', info: 'info', aviso: 'alert' };

/** Mensaje destacado. tipo: error | exito | info | aviso */
export default function Alert({ tipo = 'info', titulo, children, className = '' }) {
  return (
    <div className={`alert alert--${tipo} ${className}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <Icon name={iconos[tipo]} size={20} className="alert__icon" />
      <div>
        {titulo && <strong className="alert__title">{titulo}</strong>}
        {children && <div className="alert__body">{children}</div>}
      </div>
    </div>
  );
}
