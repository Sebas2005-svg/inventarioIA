import { useEffect, useState } from 'react';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import { api } from '../../services/api';
import { numero, fechaHora } from '../../lib/formato';
import { porcentaje } from './util';
import '../app/app.css';
import './admin.css';

function tiempoActivo(seg) {
  if (seg == null) return '—';
  if (seg < 3600) return `${Math.round(seg / 60)} min`;
  if (seg < 86400) return `${Math.round(seg / 3600)} h`;
  return `${Math.round(seg / 86400)} días`;
}

/** Estado del sistema y lotes con error de todos los clientes. */
export default function Soporte() {
  const [estado, setEstado] = useState(null);
  const [lotes, setLotes] = useState(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(null);

  const cargar = async () => {
    try {
      const [e, l] = await Promise.all([api.adminEstado(), api.adminLotesConError()]);
      setEstado(e);
      setLotes(l);
      setError('');
    } catch (e) {
      setError(e.message);
      setLotes((x) => x ?? []);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const reprocesar = async (l) => {
    setOcupado(l.loteId);
    setAviso('');
    setError('');
    try {
      await api.adminReprocesar(l.uid, l.loteId);
      setAviso(`Se reprocesan ${l.conError} filas de ${l.nombreArchivo} (${l.email}). Actualiza en unos segundos para ver el resultado.`);
      setLotes((x) => x.filter((y) => y.loteId !== l.loteId));
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(null);
    }
  };

  if (!lotes) {
    return (
      <div className="cargando-pagina">
        <Spinner size={28} />
      </div>
    );
  }

  const cuotaTono = estado ? (estado.cuota.porcentaje >= 90 ? 'rojo' : estado.cuota.porcentaje >= 70 ? 'amarillo' : 'verde') : 'verde';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Soporte y monitoreo</h1>
          <p>Estado de los servicios y cargas de clientes que terminaron con errores.</p>
        </div>
        <div className="page-head__actions">
          <Button variant="secondary" onClick={cargar}>
            <Icon name="refresh" size={18} />
            Actualizar
          </Button>
        </div>
      </div>

      {error && <Alert tipo="error">{error}</Alert>}
      {aviso && <Alert tipo="exito">{aviso}</Alert>}

      {estado && (
        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Estado del sistema</h2>
          </div>
          <div className="adm-estado">
            <div className="adm-estado__item">
              <h3>
                <Icon name="table" size={16} /> Base de datos
              </h3>
              <p>
                {estado.repositorio.ok ? <Badge tono="verde">Operativa</Badge> : <Badge tono="rojo">Con fallas</Badge>}
              </p>
              <small>
                {estado.repositorio.nombre} · {numero(estado.repositorio.latenciaMs)} ms
              </small>
            </div>
            <div className="adm-estado__item">
              <h3>
                <Icon name="sparkles" size={16} /> Modelo de IA
              </h3>
              <p>{estado.ia.nombre || '—'}</p>
              <small>Lotes en cola: {numero(estado.cola.pendientes)}</small>
            </div>
            <div className="adm-estado__item">
              <h3>
                <Icon name="bolt" size={16} /> Cuota diaria de IA
              </h3>
              <p>{porcentaje(estado.cuota.porcentaje)}</p>
              <ProgressBar valor={estado.cuota.porcentaje} max={100} tono={cuotaTono} label="Cuota diaria de IA usada" />
              <small>
                {numero(estado.cuota.solicitudesHoy)} de {numero(estado.cuota.cuotaDiaria)} solicitudes hoy
              </small>
            </div>
            <div className="adm-estado__item">
              <h3>
                <Icon name="clock" size={16} /> Servidor
              </h3>
              <p>{tiempoActivo(estado.servidor.activoSeg)}</p>
              <small>Activo desde el último reinicio · Node {estado.servidor.node}</small>
            </div>
          </div>
        </section>
      )}

      <section className="card">
        <div className="card__head">
          <h2 className="card__title">Cargas con errores</h2>
          <span className="adm-nota">Reprocesar usa las filas del plan del cliente; las que vuelvan a fallar no se descuentan.</span>
        </div>
        {lotes.length ? (
          <div className="tabla-wrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Archivo</th>
                  <th>Fecha</th>
                  <th className="num">Correctas</th>
                  <th className="num">Con error</th>
                  <th className="num">Acción</th>
                </tr>
              </thead>
              <tbody>
                {lotes.map((l) => (
                  <tr key={l.loteId}>
                    <td>
                      <div className="adm-usuario">
                        <strong>{l.negocio || '—'}</strong>
                        <span>{l.email}</span>
                      </div>
                    </td>
                    <td>
                      <strong>{l.nombreArchivo}</strong>
                      {l.motivos.length > 0 && (
                        <ul className="adm-motivos">
                          {l.motivos.map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td>{fechaHora(l.creado)}</td>
                    <td className="num">{numero(l.completadas)}</td>
                    <td className="num">
                      <Badge tono="rojo">{numero(l.conError)}</Badge>
                    </td>
                    <td>
                      <div className="adm-acciones">
                        <Button size="sm" onClick={() => reprocesar(l)} disabled={ocupado === l.loteId}>
                          {ocupado === l.loteId ? <Spinner size={16} /> : <Icon name="refresh" size={16} />}
                          Reprocesar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="adm-nota">No hay cargas con errores pendientes. </p>
        )}
      </section>
    </>
  );
}
