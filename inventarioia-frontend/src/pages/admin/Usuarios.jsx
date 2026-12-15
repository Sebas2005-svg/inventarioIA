import { useEffect, useMemo, useState } from 'react';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import { api } from '../../services/api';
import { numero, fecha } from '../../lib/formato';
import { haceCuanto } from './util';
import '../app/app.css';
import './admin.css';

const PLANES = [
  { id: 'gratuito', nombre: 'Gratuito' },
  { id: 'emprende', nombre: 'Emprende' },
  { id: 'pro', nombre: 'Pro' },
];

/** Gestión de usuarios: plan, suspensión y contador del mes de cada cliente. */
export default function Usuarios() {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [ocupado, setOcupado] = useState(null);
  const [confirmar, setConfirmar] = useState(null); // { tipo: 'suspender' | 'reiniciar', usuario }

  const cargar = async () => {
    try {
      setLista(await api.adminUsuarios());
      setError('');
    } catch (e) {
      setError(e.message);
      setLista((l) => l ?? []);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (lista || []).filter((u) => !q || `${u.negocio} ${u.email}`.toLowerCase().includes(q));
  }, [lista, busqueda]);

  const reemplazar = (u) => setLista((l) => l.map((x) => (x.uid === u.uid ? u : x)));

  async function accion(uid, fn, mensaje) {
    setOcupado(uid);
    setAviso('');
    setError('');
    try {
      reemplazar(await fn());
      setAviso(mensaje);
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(null);
      setConfirmar(null);
    }
  }

  const cambiarPlan = (u, plan) =>
    accion(u.uid, () => api.adminActualizarUsuario(u.uid, { plan }), `Plan de ${u.email} cambiado a ${PLANES.find((p) => p.id === plan).nombre}.`);

  const ejecutarConfirmado = () => {
    const { tipo, usuario: u } = confirmar;
    if (tipo === 'suspender') {
      const valor = !u.suspendido;
      accion(u.uid, () => api.adminActualizarUsuario(u.uid, { suspendido: valor }), `Cuenta de ${u.email} ${valor ? 'suspendida' : 'reactivada'}.`);
    } else {
      accion(u.uid, () => api.adminReiniciarUso(u.uid), `Contador del mes de ${u.email} reiniciado.`);
    }
  };

  if (!lista) {
    return (
      <div className="cargando-pagina">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Usuarios</h1>
          <p>Clientes registrados, su uso del mes y acciones de cuenta. Cada cambio queda en el registro de auditoría.</p>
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

      <section className="card">
        <div className="adm-filtros">
          <input
            type="search"
            placeholder="Buscar por negocio o correo"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar usuarios"
          />
        </div>

        {filtrados.length ? (
          <div className="tabla-wrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Plan</th>
                  <th>Uso del mes</th>
                  <th>Actividad</th>
                  <th>Estado</th>
                  <th className="num">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((u) => {
                  const tono = u.porcentajeUso >= 100 ? 'rojo' : u.porcentajeUso >= 80 ? 'amarillo' : 'verde';
                  return (
                    <tr key={u.uid} className={u.suspendido ? 'adm-fila--suspendida' : ''}>
                      <td>
                        <div className="adm-usuario">
                          <strong>{u.negocio || '—'}</strong>
                          <span>{u.email}</span>
                        </div>
                      </td>
                      <td>
                        <select
                          className="adm-select"
                          value={u.plan}
                          disabled={ocupado === u.uid}
                          onChange={(e) => cambiarPlan(u, e.target.value)}
                          aria-label={`Plan de ${u.email}`}
                        >
                          {PLANES.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nombre}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="adm-uso">
                          <ProgressBar valor={u.usadas} max={u.limite} tono={tono} label={`Uso de ${u.email}`} />
                          <span>
                            {numero(u.usadas)} / {numero(u.limite)}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="adm-usuario">
                          <span>Último acceso: {haceCuanto(u.ultimoAcceso)}</span>
                          <span>
                            Registro: {fecha(u.creado)} · {numero(u.cargas)} {u.cargas === 1 ? 'carga' : 'cargas'}
                          </span>
                        </div>
                      </td>
                      <td>{u.suspendido ? <Badge tono="rojo">Suspendida</Badge> : <Badge tono="verde">Activa</Badge>}</td>
                      <td>
                        <div className="adm-acciones adm-acciones--columna">
                          {ocupado === u.uid ? (
                            <Spinner size={18} />
                          ) : (
                            <>
                              <Button size="sm" variant="secondary" onClick={() => setConfirmar({ tipo: 'reiniciar', usuario: u })}>
                                Reiniciar uso
                              </Button>
                              <Button
                                size="sm"
                                variant={u.suspendido ? 'primary' : 'danger'}
                                onClick={() => setConfirmar({ tipo: 'suspender', usuario: u })}
                              >
                                {u.suspendido ? 'Reactivar' : 'Suspender'}
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="adm-nota">{lista.length ? 'Ningún cliente coincide con la búsqueda.' : 'Todavía no hay clientes registrados.'}</p>
        )}
      </section>

      <Modal
        abierto={Boolean(confirmar)}
        onCerrar={() => setConfirmar(null)}
        titulo={
          confirmar?.tipo === 'reiniciar'
            ? 'Reiniciar el contador del mes'
            : confirmar?.usuario.suspendido
              ? 'Reactivar la cuenta'
              : 'Suspender la cuenta'
        }
        acciones={
          <>
            <Button variant="secondary" onClick={() => setConfirmar(null)}>
              Cancelar
            </Button>
            <Button variant={confirmar?.tipo === 'suspender' && !confirmar?.usuario.suspendido ? 'danger' : 'primary'} onClick={ejecutarConfirmado}>
              Confirmar
            </Button>
          </>
        }
      >
        {confirmar?.tipo === 'reiniciar' && (
          <p>
            Las filas usadas este mes por <strong>{confirmar.usuario.email}</strong> volverán a 0 ({numero(confirmar.usuario.usadas)} usadas
            ahora). Úsalo para compensar fallas del servicio.
          </p>
        )}
        {confirmar?.tipo === 'suspender' &&
          (confirmar.usuario.suspendido ? (
            <p>
              <strong>{confirmar.usuario.email}</strong> podrá volver a iniciar sesión y usar el servicio.
            </p>
          ) : (
            <p>
              <strong>{confirmar.usuario.email}</strong> no podrá iniciar sesión ni usar el servicio hasta que reactives la cuenta. Sus datos
              no se borran.
            </p>
          ))}
      </Modal>
    </>
  );
}
