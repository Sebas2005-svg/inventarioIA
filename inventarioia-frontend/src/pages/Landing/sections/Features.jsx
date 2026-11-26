import Icon from '../../../components/ui/Icon';
import { features } from '../../../data/landing';
import './Features.css';

export default function Features() {
  return (
    <section id="funcionalidades" className="section" aria-labelledby="funcionalidades-titulo">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Funcionalidades</span>
          <h2 id="funcionalidades-titulo" className="section-title">
            Todo lo que necesitas para un catálogo profesional
          </h2>
          <p className="section-lead">
            Pensado para dueños de negocio que manejan planillas, no para expertos en inteligencia
            artificial.
          </p>
        </div>

        <ul className="features">
          {features.map((f) => (
            <li key={f.title} className="feature">
              <div className="feature__icon">
                <Icon name={f.icon} size={22} />
              </div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
