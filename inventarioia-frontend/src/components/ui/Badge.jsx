import './ui.css';

/** Etiqueta de estado. tono: neutral | verde | amarillo | rojo | azul */
export default function Badge({ tono = 'neutral', children }) {
  return <span className={`badge badge--${tono}`}>{children}</span>;
}
