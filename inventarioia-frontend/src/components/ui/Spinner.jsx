import './ui.css';

export default function Spinner({ size = 20, label = 'Cargando' }) {
  return (
    <span className="spinner" style={{ width: size, height: size }} role="status" aria-label={label} />
  );
}
