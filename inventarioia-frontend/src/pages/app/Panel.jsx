import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import TablaLotes from '../../components/app/TablaLotes';
import { useAuth } from '../../context/AuthContext';
import { useUso } from '../../context/UsoContext';
import { useLotes } from '../../hooks/useLotes';
import { numero, saludo } from '../../lib/formato';
import './app.css';

/** Panel principal: contador del mes (HU-20) y últimas cargas. */
export default function Panel() {
  const { usuario } = useAuth();
  const { uso } = useUso();
  const { lotes, error, setError } = useLotes();

  const fichas = lotes?.reduce((t, l) => t + (l.completadas || 0), 0) ?? 0;
  const pct = uso?.limite ? uso.usadas / uso.limite : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>
            {saludo()}, {usuario?.negocio || 'emprendedor'}
          </h1>
          <p>Este es el resumen de tu catálogo y del uso de tu plan este mes.</p>
        </div>
        <div className="page-head__actions">
          <Button to="/app/ficha" size="lg" variant="secondary">
            <Icon name="bolt" size={18} /> Ficha individual
          </Button>
          <Button to="/app/cargar" size="lg">
            <Icon name="upload" size={18} /> Cargar productos
          </Button>
        </div>
      </div>

      {uso && uso.disponibles > 0 && uso.usadas / uso.limite >= 0.8 && (
        <Alert tipo="info" titulo="Te queda poco de tu plan" className="panel__alerta">
          Usaste el {Math.round((uso.usadas / uso.limite) * 100)}% de tus filas de este mes. Te quedan{' '}
          {numero(uso.disponibles)}. <Link to="/app/plan">Revisa los planes</Link> si necesitas más.
        </Alert>
      )}

      {uso && uso.disponibles === 0 && (
        <Alert tipo="aviso" titulo="Alcanzaste el límite de tu plan" className="panel__alerta">
          Ya usaste las {numero(uso.limite)} filas de este mes. <Link to="/app/plan">Cambia de plan</Link> para seguir
          generando fichas.
        </Alert>
      )}

      <div className="stats">
        <div className="stat-card">
          <div className="stat-card__label">Filas usadas este mes</div>
          <div className="stat-card__value">
            {uso ? numero(uso.usadas) : '—'} <small>de {uso ? numero(uso.limite) : '—'}</small>
          </div>
          <ProgressBar
            valor={uso?.usadas || 0}
            max={uso?.limite || 1}
            tono={pct >= 1 ? 'rojo' : pct >= 0.8 ? 'amarillo' : 'verde'}
            label="Filas usadas este mes"
          />
          <div className="stat-card__hint">
            Plan {uso?.nombrePlan || '—'} · quedan {uso ? numero(uso.disponibles) : '—'} filas
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Fichas generadas</div>
          <div className="stat-card__value">{lotes ? numero(fichas) : '—'}</div>
          <div className="stat-card__hint">En los últimos 90 días</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Cargas realizadas</div>
          <div className="stat-card__value">{lotes ? numero(lotes.length) : '—'}</div>
          <div className="stat-card__hint">Archivos .xlsx y .csv procesados</div>
        </div>
      </div>

      <section className="card">
        <div className="card__head">
          <h2 className="card__title">Cargas recientes</h2>
          {lotes?.length > 0 && <Link to="/app/historial">Ver historial completo</Link>}
        </div>

        {error && (
          <Alert tipo="error" className="panel__alerta">
            {error}{' '}
            <button className="link-btn" onClick={() => setError('')}>
              Cerrar
            </button>
          </Alert>
        )}

        {!lotes ? (
          <div className="cargando-pagina">
            <Spinner size={28} />
          </div>
        ) : lotes.length === 0 ? (
          <div className="vacio">
            <div className="vacio__icon">
              <Icon name="table" size={26} />
            </div>
            <h2>Aún no has cargado productos</h2>
            <p>Descarga la plantilla, completa tus productos y súbela. Recibirás tu archivo con las fichas listas.</p>
            <Button to="/app/cargar">Cargar mi primer archivo</Button>
          </div>
        ) : (
          <TablaLotes lotes={lotes.slice(0, 5)} onError={setError} />
        )}
      </section>
    </>
  );
}
