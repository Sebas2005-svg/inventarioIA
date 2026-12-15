import { useEffect, useState } from 'react';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import { api } from '../../services/api';
import { numero } from '../../lib/formato';
import { MESES, pesos, segundos } from './util';
import '../app/app.css';
import './admin.css';

/** Gráfico de barras de fichas generadas por día, con tooltip al pasar el mouse o con el teclado. */
function FichasPorDia({ dias }) {
  const [tip, setTip] = useState(null);
  const max = Math.max(1, ...dias.map((d) => d.fichas));
  const mostrar = (d, e) => {
    const caja = e.currentTarget.parentElement.getBoundingClientRect();
    const col = e.currentTarget.getBoundingClientRect();
    setTip({ d, x: col.left - caja.left + col.width / 2, y: col.top - caja.top + col.height * (1 - d.fichas / max) - 8 });
  };
  return (
    <div className="adm-chart">
      <span className="adm-chart__max">máx. {numero(max)}</span>
      <div className="adm-chart__plot" onMouseLeave={() => setTip(null)}>
        {dias.map((d) => (
          <div
            key={d.dia}
            className="adm-chart__col"
            tabIndex={0}
            aria-label={`Día ${Number(d.dia.slice(8))}: ${d.fichas} fichas, ${d.errores} con error`}
            onMouseEnter={(e) => mostrar(d, e)}
            onFocus={(e) => mostrar(d, e)}
            onBlur={() => setTip(null)}
          >
            <div className="adm-chart__bar" style={{ height: `${(d.fichas / max) * 100}%` }} />
          </div>
        ))}
        {tip && (
          <div className="adm-tip" style={{ left: tip.x, top: Math.max(tip.y, 40) }}>
            <strong>Día {Number(tip.d.dia.slice(8))}</strong>
            {numero(tip.d.fichas)} fichas · {numero(tip.d.errores)} con error
            <br />
            {numero(tip.d.solicitudes)} solicitudes a la IA
          </div>
        )}
      </div>
      <div className="adm-chart__eje" aria-hidden="true">
        <span>1</span>
        <span>{Number(dias[dias.length - 1]?.dia.slice(8) || 1)}</span>
      </div>
      <table className="sr-only">
        <caption>Fichas generadas por día</caption>
        <thead>
          <tr>
            <th>Día</th>
            <th>Fichas</th>
            <th>Con error</th>
          </tr>
        </thead>
        <tbody>
          {dias.map((d) => (
            <tr key={d.dia}>
              <td>{d.dia}</td>
              <td>{d.fichas}</td>
              <td>{d.errores}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Resumen del negocio: clientes, ingresos estimados, fichas, errores y rendimiento. */
export default function Resumen() {
  const [m, setM] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = async () => {
    setCargando(true);
    try {
      setM(await api.adminMetricas());
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  if (!m) {
    return error ? (
      <Alert tipo="error">{error}</Alert>
    ) : (
      <div className="cargando-pagina">
        <Spinner size={28} />
      </div>
    );
  }

  const [anio, mes] = m.mes.split('-').map(Number);
  const activos = m.clientes - m.suspendidos;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Resumen del negocio</h1>
          <p>
            Métricas de {MESES[mes - 1]} {anio}. Los ingresos son una estimación según el plan de cada cliente activo.
          </p>
        </div>
        <div className="page-head__actions">
          <Button variant="secondary" onClick={cargar} disabled={cargando}>
            {cargando ? <Spinner size={16} /> : <Icon name="refresh" size={18} />}
            Actualizar
          </Button>
        </div>
      </div>

      {error && <Alert tipo="error">{error}</Alert>}

      <div className="adm-stats">
        <div className="stat-card">
          <div className="stat-card__label">Ingresos mensuales estimados</div>
          <div className="stat-card__value">{pesos(m.ingresosMensuales)}</div>
          <div className="stat-card__hint">CLP, clientes activos con plan pagado</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Clientes</div>
          <div className="stat-card__value">{numero(m.clientes)}</div>
          <div className="stat-card__hint">
            {numero(activos)} activos · {numero(m.suspendidos)} suspendidos
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Fichas generadas este mes</div>
          <div className="stat-card__value">{numero(m.fichasMes)}</div>
          <div className="stat-card__hint">{numero(m.solicitudesMes)} solicitudes a la IA</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Tiempo promedio por producto</div>
          <div className="stat-card__value">{segundos(m.tiempoPromedioMs)}</div>
          <div className="stat-card__hint">
            Tasa de error: {m.tasaError.toLocaleString('es-CL')} % ({numero(m.erroresMes)} fichas)
          </div>
        </div>
      </div>

      <div className="adm-grid">
        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Fichas generadas por día</h2>
            <span className="adm-nota">Pasa el mouse sobre una barra para ver el detalle</span>
          </div>
          <FichasPorDia dias={m.porDia} />
        </section>

        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Clientes por plan</h2>
          </div>
          <div className="adm-planes">
            {m.planes.map((p) => (
              <div key={p.id}>
                <div className="adm-plan__fila">
                  <strong>{p.nombre}</strong>
                  <span>
                    {numero(p.clientes)} · {pesos(p.clientes * p.precio)}
                  </span>
                </div>
                <ProgressBar valor={p.clientes} max={Math.max(1, activos)} label={`Clientes del plan ${p.nombre}`} />
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 20 }}>
        <div className="card__head">
          <h2 className="card__title">Clientes cerca de su límite</h2>
          <span className="adm-nota">80 % o más del plan usado: candidatos a mejorar de plan</span>
        </div>
        {m.cercaDelLimite.length ? (
          <div className="tabla-wrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Plan</th>
                  <th>Uso del mes</th>
                </tr>
              </thead>
              <tbody>
                {m.cercaDelLimite.map((c) => {
                  const pct = Math.round((c.usadas / c.limite) * 100);
                  return (
                    <tr key={c.uid}>
                      <td>
                        <div className="adm-usuario">
                          <strong>{c.negocio || '—'}</strong>
                          <span>{c.email}</span>
                        </div>
                      </td>
                      <td>{c.plan}</td>
                      <td>
                        <div className="adm-uso">
                          <ProgressBar valor={c.usadas} max={c.limite} tono={pct >= 100 ? 'rojo' : 'amarillo'} label={`Uso de ${c.email}`} />
                          <span>
                            {numero(c.usadas)} / {numero(c.limite)}
                          </span>
                          <Badge tono={pct >= 100 ? 'rojo' : 'amarillo'}>{pct >= 100 ? 'Sin filas' : `${pct} %`}</Badge>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="adm-nota">Ningún cliente ha usado el 80 % de su plan este mes.</p>
        )}
      </section>
    </>
  );
}
