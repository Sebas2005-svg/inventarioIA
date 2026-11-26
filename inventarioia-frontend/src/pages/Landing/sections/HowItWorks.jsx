import Icon from '../../../components/ui/Icon';
import { steps } from '../../../data/landing';
import './HowItWorks.css';

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="section how" aria-labelledby="como-funciona-titulo">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Cómo funciona</span>
          <h2 id="como-funciona-titulo" className="section-title">
            Tu catálogo completo en tres pasos
          </h2>
          <p className="section-lead">
            Trabajas con la planilla que ya tienes. No cambias tu tienda, tu sistema ni tu forma de
            trabajar.
          </p>
        </div>

        <ol className="how__steps">
          {steps.map((s, i) => (
            <li key={s.title} className="how__step">
              <div className="how__icon">
                <Icon name={s.icon} size={26} />
                <span className="how__num">{i + 1}</span>
              </div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
