import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import './Hero.css';

const rows = [
  { name: 'Polerón oversize algodón', status: 'done' },
  { name: 'Jeans mom fit tiro alto', status: 'done' },
  { name: 'Aros de plata con perla', status: 'done' },
  { name: 'Mochila urbana impermeable', status: 'working' },
  { name: 'Audífonos inalámbricos over-ear', status: 'queued' },
];

const statusLabel = { done: 'Listo', working: 'Generando…', queued: 'En cola' };

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero__bg" aria-hidden="true" />
      <div className="container hero__inner">
        <div className="hero__copy">
          <span className="hero__pill">
            <Icon name="sparkles" size={16} /> Generación con IA para todo tu catálogo
          </span>

          <h1 className="hero__title">
            Sube tu planilla. <span>Recíbela lista para vender.</span>
          </h1>

          <p className="hero__lead">
            InventarioIA completa tu Excel de productos con un <strong>título SEO</strong>, una{' '}
            <strong>descripción comercial</strong> y <strong>etiquetas</strong> para cada fila. Todo
            tu catálogo en minutos, sin escribir una sola instrucción.
          </p>

          <div className="hero__ctas">
            <Button to="/registro" size="lg">
              Probar gratis <Icon name="arrowRight" size={18} />
            </Button>
            <Button href="#como-funciona" size="lg" variant="secondary">
              Ver cómo funciona
            </Button>
          </div>

          <ul className="hero__trust">
            <li>
              <Icon name="check" size={18} /> 30 productos gratis al mes
            </li>
            <li>
              <Icon name="check" size={18} /> Sin tarjeta de crédito
            </li>
            <li>
              <Icon name="check" size={18} /> Archivos .xlsx y .csv
            </li>
          </ul>
        </div>

        {/* Vista previa ilustrativa del panel de carga */}
        <div className="hero__visual" aria-label="Ejemplo de un catálogo procesándose">
          <div className="mock">
            <div className="mock__bar">
              <span />
              <span />
              <span />
            </div>

            <div className="mock__file">
              <div className="mock__file-icon">
                <Icon name="file" size={22} />
              </div>
              <div className="mock__file-info">
                <strong>catalogo_temporada.xlsx</strong>
                <span>142 productos · 3 columnas nuevas</span>
              </div>
              <span className="mock__percent">68%</span>
            </div>

            <div className="mock__progress" role="progressbar" aria-valuenow={68} aria-valuemin={0} aria-valuemax={100}>
              <div className="mock__progress-fill" />
            </div>

            <ul className="mock__rows">
              {rows.map((r) => (
                <li key={r.name} className={`mock__row mock__row--${r.status}`}>
                  <span className="mock__dot" />
                  <span className="mock__name">{r.name}</span>
                  <span className="mock__status">{statusLabel[r.status]}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mock-card">
            <span className="mock-card__label">Título SEO generado</span>
            <p className="mock-card__title">Polerón Oversize de Algodón con Capucha · Unisex S a XL</p>
            <div className="mock-card__tags">
              <span>polerón oversize</span>
              <span>ropa urbana</span>
              <span>unisex</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
