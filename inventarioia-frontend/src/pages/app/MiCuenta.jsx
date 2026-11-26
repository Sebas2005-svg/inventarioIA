import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useUso } from '../../context/UsoContext';
import { api } from '../../services/api';
import { useFirebase } from '../../config';
import './app.css';
import './MiCuenta.css';

/** Datos de la cuenta, cambio de contraseña y eliminación de la cuenta (RNF-06). */
export default function MiCuenta() {
  const { usuario, recuperarContrasena, reautenticar, eliminarCuenta } = useAuth();
  const { uso } = useUso();
  const navigate = useNavigate();

  const [enviandoClave, setEnviandoClave] = useState(false);
  const [mensajeClave, setMensajeClave] = useState('');

  const [abierto, setAbierto] = useState(false);
  const [password, setPassword] = useState('');
  const [entiendo, setEntiendo] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState('');

  const cambiarClave = async () => {
    setEnviandoClave(true);
    try {
      await recuperarContrasena(usuario.email);
      setMensajeClave(
        useFirebase
          ? `Te enviamos un enlace a ${usuario.email} para definir una nueva contraseña.`
          : 'Modo demostración: en producción se enviará un enlace a tu correo para definir una nueva contraseña.'
      );
    } finally {
      setEnviandoClave(false);
    }
  };

  const cerrarModal = () => {
    setAbierto(false);
    setPassword('');
    setEntiendo(false);
    setErrorEliminar('');
  };

  const eliminar = async () => {
    if (!password) {
      setErrorEliminar('Ingresa tu contraseña para confirmar.');
      return;
    }
    setEliminando(true);
    setErrorEliminar('');
    try {
      await reautenticar(password); // 1. confirma la identidad
      await api.eliminarDatos(); // 2. borra archivos y fichas
      await eliminarCuenta(); // 3. borra la cuenta y cierra la sesión
      navigate('/', { replace: true });
    } catch (e) {
      setErrorEliminar(e.message);
      setEliminando(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mi cuenta</h1>
          <p>Revisa tus datos y administra la privacidad de tu información.</p>
        </div>
      </div>

      <section className="card">
        <h2 className="card__title">Datos de la cuenta</h2>
        <dl className="cuenta__datos">
          <div>
            <dt>Negocio</dt>
            <dd>{usuario?.negocio || '—'}</dd>
          </div>
          <div>
            <dt>Correo</dt>
            <dd>{usuario?.email}</dd>
          </div>
          <div>
            <dt>Plan</dt>
            <dd>
              {uso?.nombrePlan || '—'} <Link to="/app/plan">Cambiar</Link>
            </dd>
          </div>
        </dl>
      </section>

      <section className="card">
        <h2 className="card__title">Contraseña</h2>
        <p className="cuenta__texto">Te enviaremos un enlace a tu correo para que definas una nueva contraseña.</p>
        {mensajeClave && (
          <Alert tipo="exito" className="cuenta__alerta">
            {mensajeClave}
          </Alert>
        )}
        <Button variant="secondary" onClick={cambiarClave} disabled={enviandoClave}>
          {enviandoClave ? <Spinner size={16} /> : <Icon name="mail" size={18} />}
          Cambiar contraseña
        </Button>
      </section>

      <section className="card">
        <h2 className="card__title">Tus datos</h2>
        <ul className="cuenta__lista">
          <li>
            <Icon name="shield" size={18} /> Solo tú puedes ver tus archivos y fichas.
          </li>
          <li>
            <Icon name="clock" size={18} /> Los archivos cargados y generados se eliminan automáticamente a los 90 días.
          </li>
          <li>
            <Icon name="info" size={18} /> Revisa cómo tratamos tu información en la{' '}
            <Link to="/privacidad">política de privacidad</Link>.
          </li>
        </ul>
      </section>

      <section className="card cuenta__peligro">
        <div>
          <h2 className="card__title">Eliminar cuenta</h2>
          <p className="cuenta__texto">
            Se borrarán tu cuenta, tus archivos y todas tus fichas de forma permanente. Esta acción no se puede deshacer.
          </p>
        </div>
        <Button variant="danger" onClick={() => setAbierto(true)}>
          Eliminar mi cuenta
        </Button>
      </section>

      <Modal
        abierto={abierto}
        onCerrar={cerrarModal}
        titulo="¿Eliminar tu cuenta?"
        acciones={
          <>
            <Button variant="ghost" onClick={cerrarModal} disabled={eliminando}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={eliminar} disabled={!entiendo || eliminando}>
              {eliminando && <Spinner size={16} />}
              Eliminar definitivamente
            </Button>
          </>
        }
      >
        <div className="cuenta__modal">
          <p>
            Se eliminarán la cuenta <strong>{usuario?.email}</strong>, tus cargas y tus fichas. No podrás recuperarlas.
          </p>
          {errorEliminar && <Alert tipo="error">{errorEliminar}</Alert>}
          <Field
            label="Confirma con tu contraseña"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <label className="auth__consent">
            <input type="checkbox" checked={entiendo} onChange={(e) => setEntiendo(e.target.checked)} />
            <span>Entiendo que esta acción es permanente.</span>
          </label>
        </div>
      </Modal>
    </>
  );
}
