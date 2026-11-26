import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/auth/AuthLayout';
import Field from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { validarCorreo } from '../../lib/formularios';

/** HU-02 · Inicio de sesión con correo y contraseña. */
export default function Login() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrores((er) => ({ ...er, [e.target.name]: null }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    const nuevos = {
      email: validarCorreo(form.email),
      password: form.password ? null : 'Ingresa tu contraseña.',
    };
    setErrores(nuevos);
    setErrorGeneral('');
    if (Object.values(nuevos).some(Boolean)) return;

    setEnviando(true);
    try {
      await iniciarSesion(form);
      navigate(location.state?.desde || '/app', { replace: true });
    } catch (err) {
      setErrorGeneral(err.message);
      setEnviando(false);
    }
  };

  return (
    <AuthLayout
      titulo="Inicia sesión"
      subtitulo="Ingresa para cargar tus catálogos y revisar tus fichas."
      pie={
        <>
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="auth__link">
            Crea una gratis
          </Link>
        </>
      }
    >
      <form className="auth__form" onSubmit={enviar} noValidate>
        {location.state?.mensaje && <Alert tipo="exito">{location.state.mensaje}</Alert>}
        {errorGeneral && <Alert tipo="error">{errorGeneral}</Alert>}

        <Field
          label="Correo"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={form.email}
          onChange={cambiar}
          error={errores.email}
          autoFocus
        />
        <Field
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={cambiar}
          error={errores.password}
        />

        <div className="auth__row">
          <span />
          <Link to="/recuperar" className="auth__link">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <Button type="submit" size="lg" block disabled={enviando}>
          {enviando ? <Spinner size={18} label="Ingresando" /> : null}
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </Button>
      </form>
    </AuthLayout>
  );
}
