import { useEffect, useRef } from 'react';
import Icon from './Icon';
import './ui.css';

/** Ventana de diálogo accesible basada en <dialog>. */
export default function Modal({ abierto, onCerrar, titulo, children, acciones }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className="modal"
      onClose={onCerrar}
      onClick={(e) => e.target === ref.current && onCerrar()}
      aria-labelledby="modal-titulo"
    >
      <div className="modal__box">
        <header className="modal__head">
          <h2 id="modal-titulo">{titulo}</h2>
          <button className="modal__close" onClick={onCerrar} aria-label="Cerrar">
            <Icon name="close" size={20} />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {acciones && <footer className="modal__actions">{acciones}</footer>}
      </div>
    </dialog>
  );
}
