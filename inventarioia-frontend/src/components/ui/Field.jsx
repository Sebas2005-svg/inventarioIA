import { useId, useState } from 'react';
import Icon from './Icon';
import './ui.css';

/** Campo de formulario con etiqueta, ayuda y mensaje de error accesibles. */
export default function Field({ label, error, hint, type = 'text', as = 'input', className = '', ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const esPassword = type === 'password';
  const Control = as;
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`}>
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      <div className="field__control">
        <Control
          id={id}
          type={as === 'input' ? (esPassword && visible ? 'text' : type) : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className="field__input"
          {...props}
        />
        {esPassword && (
          <button
            type="button"
            className="field__toggle"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field__error">
          {error}
        </p>
      )}
    </div>
  );
}
