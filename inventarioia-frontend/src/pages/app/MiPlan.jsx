import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import { api } from '../../services/api';
import { useUso } from '../../context/UsoContext';
import { plans, planIncludes } from '../../data/landing';
import { numero } from '../../lib/formato';
import './app.css';
import './MiPlan.css';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * HU-21 · Ver el plan y cambiarlo en un máximo de 3 pasos:
 * 1) elegir plan · 2) confirmar · 3) plan aplicado.
 * En el prototipo el cobro con Mercado Pago está simulado (sin cargo real).
 */
export default function MiPlan() {
  const { uso, setUso } = useUso();
  const [params, setParams] = useSearchParams();
  const [elegido, setElegido] = useState(null);
  const [cambiando, setCambiando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    const id = params.get('seleccion');
    const plan = plans.find((p) => p.id === id);
    if (plan && uso && plan.id !== uso.plan) setElegido(plan);
  }, [params, uso]);

  const cerrar = () => {
    setElegido(null);
    setError('');
    if (params.has('seleccion')) setParams({}, { replace: true });
  };

  const confirmar = async () => {
    setCambiando(true);
    setError('');
    try {
      const nuevo = await api.cambiarPlan(elegido.id);
      setUso(nuevo);
      setExito(`Listo, ahora tienes el plan ${elegido.name} con ${numero(elegido.limite)} filas al mes.`);
      cerrar();
    } catch (e) {
      setError(e.message);
    } finally {
      setCambiando(false);
    }
  };

  if (!uso) {
    return (
      <div className="cargando-pagina">
        <Spinner size={28} />
      </div>
    );
  }

  const actual = plans.find((p) => p.id === uso.plan);
  const [anio, mes] = uso.mes.split('-').map(Number);
  const pct = uso.limite ? uso.usadas / uso.limite : 0;
  const esSuperior = elegido && actual && elegido.limite > actual.limite;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mi plan</h1>
          <p>Revisa tu consumo del mes y cámbiate de plan cuando tu negocio lo necesite.</p>
        </div>
      </div>

      {exito && (
        <Alert tipo="exito" className="lote__bloque">
          {exito}
        </Alert>
      )}

      <section className="card plan-actual">
        <div>
          <span className="plan-actual__label">Plan actual</span>
          <h2>
            {actual.name} <small>{actual.price === '$0' ? 'Gratis' : `${actual.price} al mes`}</small>
          </h2>
        </div>
        <div className="plan-actual__uso">
          <div className="plan-actual__uso-head">
            <span>
              Uso de {MESES[mes - 1]} {anio}
            </span>
            <strong>
              {numero(uso.usadas)} / {numero(uso.limite)} filas
            </strong>
          </div>
          <ProgressBar
            valor={uso.usadas}
            max={uso.limite}
            tono={pct >= 1 ? 'rojo' : pct >= 0.8 ? 'amarillo' : 'verde'}
            label="Uso del mes"
          />
          <p>
            Te quedan <strong>{numero(uso.disponibles)}</strong> filas. El contador se reinicia el primer día de cada mes.
          </p>
        </div>
      </section>

      <h2 className="planes__titulo">Planes disponibles</h2>
      <div className="planes">
        {plans.map((p) => {
          const esActual = p.id === uso.plan;
          return (
            <article key={p.id} className={`plan-op ${esActual ? 'is-actual' : ''}`}>
              {esActual && <span className="plan-op__badge">Tu plan</span>}
              <h3>{p.name}</h3>
              <div className="plan-op__precio">
                <strong>{p.price}</strong> <span>{p.period}</span>
              </div>
              <p className="plan-op__filas">
                <strong>{numero(p.limite)}</strong> productos al mes
              </p>
              <p className="plan-op__desc">{p.description}</p>
              <Button
                variant={esActual ? 'secondary' : p.limite > actual.limite ? 'primary' : 'secondary'}
                block
                disabled={esActual}
                onClick={() => {
                  setExito('');
                  setElegido(p);
                }}
              >
                {esActual ? 'Plan actual' : p.limite > actual.limite ? `Mejorar a ${p.name}` : `Cambiar a ${p.name}`}
              </Button>
            </article>
          );
        })}
      </div>

      <section className="card planes__incluye">
        <h2 className="card__title">Todos los planes incluyen</h2>
        <ul>
          {planIncludes.map((i) => (
            <li key={i}>
              <Icon name="check" size={18} /> {i}
            </li>
          ))}
        </ul>
      </section>

      <Modal
        abierto={!!elegido}
        onCerrar={cerrar}
        titulo={elegido ? `Cambiar al plan ${elegido.name}` : ''}
        acciones={
          <>
            <Button variant="ghost" onClick={cerrar} disabled={cambiando}>
              Cancelar
            </Button>
            <Button onClick={confirmar} disabled={cambiando}>
              {cambiando && <Spinner size={16} />}
              {esSuperior ? `Pagar ${elegido?.price} y cambiar` : 'Confirmar cambio'}
            </Button>
          </>
        }
      >
        {elegido && (
          <div className="cambio">
            {error && <Alert tipo="error">{error}</Alert>}
            <div className="cambio__fila">
              <span>Plan actual</span>
              <strong>
                {actual.name} · {numero(actual.limite)} filas
              </strong>
            </div>
            <div className="cambio__fila cambio__fila--nuevo">
              <span>Nuevo plan</span>
              <strong>
                {elegido.name} · {numero(elegido.limite)} filas
              </strong>
            </div>
            <div className="cambio__fila">
              <span>Total mensual</span>
              <strong>{elegido.price === '$0' ? 'Gratis' : `${elegido.price} IVA incluido`}</strong>
            </div>
            {!esSuperior && uso.usadas > elegido.limite && (
              <Alert tipo="aviso">
                Este mes ya usaste {numero(uso.usadas)} filas: no podrás procesar más hasta el próximo mes.
              </Alert>
            )}
            {esSuperior && (
              <p className="cambio__nota">
                <Icon name="info" size={16} /> Prototipo: el pago con Mercado Pago está simulado y no se realizará ningún
                cobro.
              </p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
