import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import FichaCard from '../../components/app/FichaCard';
import { api, LimiteError } from '../../services/api';
import { useUso } from '../../context/UsoContext';
import { ESTADOS_LOTE, duracion, enProceso, fechaHora, numero } from '../../lib/formato';
import { INTERVALO_SONDEO_MS } from '../../config';
import './app.css';
import './DetalleLote.css';

/**
 * Detalle de una carga:
 *  - validado    → informe de validación (HU-06, HU-07) y control de límite (HU-22)
 *  - en proceso  → avance en segundo plano (HU-08)
 *  - terminado   → fichas (HU-09 a HU-11), edición y copia (HU-16, HU-17),
 *                  reprocesamiento (HU-13) y descarga (HU-12, HU-24)
 */
export default function DetalleLote() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { uso, refrescar } = useUso();
  const [lote, setLote] = useState(null);
  const [error, setError] = useState('');
  const [accion, setAccion] = useState('');
  const [limite, setLimite] = useState(null);
  const [verErrores, setVerErrores] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setLote(await api.obtenerLote(id));
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const procesando = lote && enProceso(lote.estado);
  useEffect(() => {
    if (!procesando) return undefined;
    const t = setInterval(cargar, INTERVALO_SONDEO_MS);
    return () => clearInterval(t);
  }, [procesando, cargar]);

  // Al terminar el lote se actualiza el contador del plan (HU-20).
  useEffect(() => {
    if (lote && !procesando) refrescar();
  }, [procesando, lote?.estado, refrescar]); // eslint-disable-line react-hooks/exhaustive-deps

  const ejecutar = async (nombre, fn) => {
    setAccion(nombre);
    setError('');
    try {
      await fn();
    } catch (e) {
      if (e instanceof LimiteError) setLimite(e);
      else setError(e.message);
    } finally {
      setAccion('');
    }
  };

  const procesar = (cantidad) =>
    ejecutar('procesar', async () => {
      setLimite(null);
      setLote(await api.procesarLote(id, cantidad != null ? { cantidad } : {}));
      refrescar();
    });

  const reprocesar = () =>
    ejecutar('reprocesar', async () => {
      setLote(await api.reprocesarLote(id));
      refrescar();
    });

  const descargar = (formato) => ejecutar(formato, () => api.descargarResultado(id, formato));

  const actualizarFicha = (f) => setLote((l) => ({ ...l, fichas: l.fichas.map((x) => (x.id === f.id ? f : x)) }));

  if (!lote) {
    return error ? (
      <div className="card vacio">
        <div className="vacio__icon">
          <Icon name="alert" size={26} />
        </div>
        <h2>No pudimos abrir esta carga</h2>
        <p>{error}</p>
        <Button to="/app/historial" variant="secondary">
          Ir al historial
        </Button>
      </div>
    ) : (
      <div className="cargando-pagina">
        <Spinner size={28} />
      </div>
    );
  }

  const estado = ESTADOS_LOTE[lote.estado];
  const terminado = lote.estado === 'completado' || lote.estado === 'con_errores';
  const validas = lote.validacion.filasValidas.length;
  const conError = lote.validacion.filasConError;
  const tiempoPorFila = terminado && lote.completadas ? lote.duracionMs / lote.completadas : null;

  return (
    <>
      <Link to="/app/historial" className="volver">
        <Icon name="chevronLeft" size={16} /> Historial
      </Link>

      <div className="page-head">
        <div>
          <div className="lote__titulo">
            <h1>{lote.nombreArchivo}</h1>
            <Badge tono={estado.tono}>{estado.texto}</Badge>
          </div>
          <p>
            Cargado el {fechaHora(lote.creado)} · {numero(lote.totalFilas)} productos detectados
          </p>
        </div>
        {terminado && (
          <div className="page-head__actions">
            <Button variant="secondary" onClick={() => descargar('csv')} disabled={!!accion}>
              {accion === 'csv' ? <Spinner size={16} /> : null}
              Exportar CSV
            </Button>
            <Button onClick={() => descargar('xlsx')} disabled={!!accion}>
              {accion === 'xlsx' ? <Spinner size={16} /> : <Icon name="download" size={18} />}
              Descargar Excel
            </Button>
          </div>
        )}
      </div>

      {error && (
        <Alert tipo="error" className="lote__bloque">
          {error}
        </Alert>
      )}

      {/* ---------- 1. Informe de validación ---------- */}
      {lote.estado === 'validado' && (
        <section className="card">
          <h2 className="card__title">Revisión del archivo</h2>
          <div className="validacion">
            <div className="validacion__item validacion__item--ok">
              <Icon name="check" size={22} />
              <div>
                <strong>{numero(validas)}</strong>
                <span>filas listas para generar</span>
              </div>
            </div>
            <div className={`validacion__item ${conError.length ? 'validacion__item--error' : ''}`}>
              <Icon name={conError.length ? 'alert' : 'check'} size={22} />
              <div>
                <strong>{numero(conError.length)}</strong>
                <span>filas con datos incompletos</span>
              </div>
            </div>
          </div>

          {conError.length > 0 && (
            <div className="validacion__errores">
              <Alert tipo="aviso">
                Estas filas no se procesarán. Puedes corregirlas en tu archivo y cargarlo de nuevo, o continuar solo
                con las filas válidas.
              </Alert>
              <table className="tabla tabla--compacta">
                <thead>
                  <tr>
                    <th>Fila</th>
                    <th>Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {(verErrores ? conError : conError.slice(0, 5)).map((e) => (
                    <tr key={e.numero}>
                      <td className="num">{e.numero}</td>
                      <td>{e.motivo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {conError.length > 5 && (
                <button className="link-btn validacion__mas" onClick={() => setVerErrores((v) => !v)}>
                  {verErrores ? 'Ver menos' : `Ver las ${conError.length} filas con error`}
                </button>
              )}
            </div>
          )}

          {uso && (
            <p className="validacion__uso">
              Esta carga usará <strong>{numero(validas)}</strong> de tus <strong>{numero(uso.disponibles)}</strong>{' '}
              filas disponibles del plan {uso.nombrePlan}.
            </p>
          )}

          <div className="lote__acciones">
            <Button variant="ghost" onClick={() => navigate('/app/cargar')}>
              Cargar otro archivo
            </Button>
            <Button size="lg" onClick={() => procesar()} disabled={!validas || !!accion}>
              {accion === 'procesar' ? <Spinner size={18} /> : <Icon name="sparkles" size={18} />}
              Generar fichas de {numero(validas)} productos
            </Button>
          </div>
        </section>
      )}

      {/* ---------- 2. Avance ---------- */}
      {procesando && (
        <section className="card avance">
          <div className="avance__head">
            <div>
              <h2 className="card__title">
                {lote.estado === 'en_cola' ? 'Tu archivo está en cola' : 'Generando tus fichas…'}
              </h2>
              <p>Puedes seguir navegando: el proceso continúa en segundo plano.</p>
            </div>
            <span className="avance__pct">{lote.progreso}%</span>
          </div>
          <ProgressBar valor={lote.progreso} label="Avance del lote" />
          <p className="avance__detalle">
            {numero(lote.fichas.filter((f) => f.estado !== 'pendiente').length)} de {numero(lote.fichas.length)}{' '}
            productos procesados
          </p>
        </section>
      )}

      {/* ---------- 3. Resultado ---------- */}
      {terminado && (
        <section className="resumen">
          <div className="resumen__item">
            <span>Fichas generadas</span>
            <strong>{numero(lote.completadas)}</strong>
          </div>
          <div className="resumen__item">
            <span>Con error</span>
            <strong className={lote.conError ? 'txt-error' : ''}>{numero(lote.conError)}</strong>
          </div>
          <div className="resumen__item">
            <span>Tiempo total</span>
            <strong>{duracion(lote.duracionMs)}</strong>
          </div>
          <div className="resumen__item">
            <span>Promedio por producto</span>
            <strong>{duracion(tiempoPorFila)}</strong>
          </div>
        </section>
      )}

      {lote.estado === 'con_errores' && (
        <Alert tipo="aviso" titulo={lote.conError === 1 ? '1 producto no se pudo generar' : `${lote.conError} productos no se pudieron generar`} className="lote__bloque">
          <div className="lote__reproc">
            <span>Puedes volver a intentarlo solo con esas filas; las fichas ya generadas no se repiten.</span>
            <Button size="sm" variant="secondary" onClick={reprocesar} disabled={!!accion}>
              {accion === 'reprocesar' ? <Spinner size={14} /> : <Icon name="refresh" size={16} />}
              Reprocesar filas con error
            </Button>
          </div>
        </Alert>
      )}

      {lote.filasSinProcesar?.length > 0 && (
        <Alert tipo="info" className="lote__bloque">
          {numero(lote.filasSinProcesar.length)} productos quedaron pendientes por el límite de tu plan.{' '}
          <Link to="/app/plan">Cambia de plan</Link> y vuelve a cargar el archivo para generarlos.
        </Alert>
      )}

      {lote.estado !== 'validado' && (
        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Fichas de productos</h2>
            {terminado && <span className="lote__hint">Haz clic en un producto para revisarlo, editarlo o copiarlo.</span>}
          </div>
          <div className="fichas">
            {lote.fichas.map((f, i) => (
              <FichaCard
                key={f.id}
                loteId={lote.id}
                ficha={f}
                onActualizada={actualizarFicha}
                abiertaInicial={i === 0 && f.estado === 'completada'}
              />
            ))}
          </div>
        </section>
      )}

      {/* ---------- Límite del plan (HU-22) ---------- */}
      <Modal
        abierto={!!limite}
        onCerrar={() => setLimite(null)}
        titulo="Superas las filas disponibles de tu plan"
        acciones={
          <>
            <Button variant="ghost" onClick={() => setLimite(null)}>
              Cancelar
            </Button>
            {limite?.disponibles > 0 && (
              <Button variant="secondary" onClick={() => procesar(limite.disponibles)}>
                Procesar solo {numero(limite.disponibles)}
              </Button>
            )}
            <Button to="/app/plan">Cambiar de plan</Button>
          </>
        }
      >
        {limite && (
          <p>
            Esta acción requiere <strong>{numero(limite.requeridas)}</strong> filas y te quedan{' '}
            <strong>{numero(limite.disponibles)}</strong> este mes.{' '}
            {limite.disponibles > 0
              ? 'Puedes procesar solo las filas disponibles (el resto queda pendiente) o cambiarte a un plan con más filas.'
              : 'Cámbiate a un plan con más filas para continuar.'}
          </p>
        )}
      </Modal>
    </>
  );
}
