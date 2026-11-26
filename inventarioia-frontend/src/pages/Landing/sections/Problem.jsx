import { stats } from '../../../data/landing';
import './Problem.css';

export default function Problem() {
  return (
    <section className="problem" aria-labelledby="problema-titulo">
      <div className="container">
        <div className="problem__head">
          <h2 id="problema-titulo" className="problem__title">
            Escribir fichas una por una le quita horas a tu negocio.
          </h2>
          <p className="problem__lead">
            Encuestamos a 30 microempresas y pymes chilenas que venden con catálogo. Esto es lo que
            nos contaron:
          </p>
        </div>

        <dl className="problem__stats">
          {stats.map((s, i) => (
            <div key={s.label} className={`stat ${i === stats.length - 1 ? 'stat--accent' : ''}`}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
