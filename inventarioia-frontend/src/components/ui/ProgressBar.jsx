import './ui.css';

export default function ProgressBar({ valor, max = 100, tono = 'verde', label }) {
  const pct = max ? Math.min(100, Math.round((valor / max) * 100)) : 0;
  return (
    <div
      className={`progress progress--${tono}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className="progress__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
