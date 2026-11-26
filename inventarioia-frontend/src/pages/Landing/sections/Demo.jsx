import Icon from '../../../components/ui/Icon';
import { demoProduct } from '../../../data/landing';
import './Demo.css';

export default function Demo() {
  const { input, output } = demoProduct;

  return (
    <section className="section section--alt demo" aria-labelledby="demo-titulo">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Antes y después</span>
          <h2 id="demo-titulo" className="section-title">
            De una fila de Excel a una ficha lista para publicar
          </h2>
          <p className="section-lead">
            Tú pones los datos básicos. InventarioIA agrega las tres columnas que más tiempo te
            quitan.
          </p>
        </div>

        <div className="demo__grid">
          <article className="demo__card">
            <header className="demo__card-head">
              <span className="demo__badge">Tu planilla</span>
              <span className="demo__file">
                <Icon name="table" size={16} /> catalogo.xlsx
              </span>
            </header>
            <dl className="demo__fields">
              {Object.entries(input).map(([key, value]) => (
                <div key={key} className="demo__field">
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </article>

          <div className="demo__arrow" aria-hidden="true">
            <Icon name="sparkles" size={22} />
          </div>

          <article className="demo__card demo__card--result">
            <header className="demo__card-head">
              <span className="demo__badge demo__badge--green">Generado con IA</span>
              <span className="demo__file">+3 columnas</span>
            </header>

            <div className="demo__out">
              <span className="demo__out-label">
                título <em>{output.titulo.length}/70 caracteres</em>
              </span>
              <p className="demo__out-title">{output.titulo}</p>
            </div>

            <div className="demo__out">
              <span className="demo__out-label">descripción</span>
              <p>{output.descripcion}</p>
            </div>

            <div className="demo__out">
              <span className="demo__out-label">etiquetas</span>
              <div className="demo__tags">
                {output.etiquetas.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
