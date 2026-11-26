import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import './FinalCta.css';

export default function FinalCta() {
  return (
    <section className="cta" aria-labelledby="cta-titulo">
      <div className="container">
        <div className="cta__box">
          <div>
            <h2 id="cta-titulo">Dedica tu tiempo a vender, no a redactar.</h2>
            <p>Crea tu cuenta y procesa tus primeros 30 productos gratis.</p>
          </div>
          <div className="cta__actions">
            <Button to="/registro" variant="light" size="lg">
              Crear cuenta gratis <Icon name="arrowRight" size={18} />
            </Button>
            <span>Toma menos de 2 minutos</span>
          </div>
        </div>
      </div>
    </section>
  );
}
