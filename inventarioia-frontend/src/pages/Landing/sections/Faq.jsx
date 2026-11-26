import { useState } from 'react';
import Icon from '../../../components/ui/Icon';
import { faqs } from '../../../data/landing';
import './Faq.css';

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="preguntas" className="section" aria-labelledby="preguntas-titulo">
      <div className="container faq">
        <div className="faq__intro">
          <span className="eyebrow">Preguntas frecuentes</span>
          <h2 id="preguntas-titulo" className="section-title">
            ¿Tienes dudas?
          </h2>
          <p className="section-lead">
            Si no encuentras lo que buscas, escríbenos a{' '}
            <a href="mailto:contacto@inventarioia.cl">contacto@inventarioia.cl</a>.
          </p>
        </div>

        <div className="faq__list">
          {faqs.map((item, i) => {
            const isOpen = openIndex === i;
            const id = `faq-${i}`;
            return (
              <div key={item.q} className={`faq__item ${isOpen ? 'is-open' : ''}`}>
                <h3>
                  <button
                    className="faq__q"
                    aria-expanded={isOpen}
                    aria-controls={id}
                    onClick={() => setOpenIndex(isOpen ? -1 : i)}
                  >
                    <span>{item.q}</span>
                    <Icon name="plus" size={20} className="faq__icon" />
                  </button>
                </h3>
                <div id={id} className="faq__a" role="region" hidden={!isOpen}>
                  <p>{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
