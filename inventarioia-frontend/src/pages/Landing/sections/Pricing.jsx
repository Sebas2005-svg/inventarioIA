import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import { plans, planIncludes } from '../../../data/landing';
import './Pricing.css';

export default function Pricing() {
  return (
    <section id="planes" className="section section--alt" aria-labelledby="planes-titulo">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Planes</span>
          <h2 id="planes-titulo" className="section-title">
            Paga solo por los productos que procesas
          </h2>
          <p className="section-lead">
            Todos los planes incluyen las mismas funcionalidades. Elige según cuántos productos
            cargas al mes y cambia de plan cuando quieras.
          </p>
        </div>

        <div className="plans">
          {plans.map((p) => (
            <article key={p.id} className={`plan ${p.highlighted ? 'plan--featured' : ''}`}>
              {p.badge && <span className="plan__badge">{p.badge}</span>}

              <h3 className="plan__name">{p.name}</h3>
              <p className="plan__desc">{p.description}</p>

              <div className="plan__price">
                <span className="plan__amount">{p.price}</span>
                <span className="plan__period">{p.period}</span>
              </div>

              <div className="plan__rows">
                <strong>{p.rows}</strong> productos al mes
              </div>

              <ul className="plan__list">
                {planIncludes.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={18} /> {item}
                  </li>
                ))}
              </ul>

              <Button
                to={`/registro?plan=${p.id}`}
                variant={p.highlighted ? 'primary' : 'secondary'}
                size="lg"
                block
              >
                {p.cta}
              </Button>
            </article>
          ))}
        </div>

        <p className="plans__note">
          Precios mensuales en pesos chilenos, IVA incluido. Pago seguro con Mercado Pago.
        </p>
      </div>
    </section>
  );
}
