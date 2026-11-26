import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../../components/auth/AuthLayout';
import Field from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { validarContrasena, validarCorreo, validarNegocio } from '../../lib/formularios';
import { plans } from '../../data/landing';

/** HU-01 · Registro con nombre del negocio, correo y contraseña. RNF-06 · consentimiento. */
export default function Registro() {
  const { registrar } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planElegido = plans.find((p) => p.id === params.get('plan') && p.id !== 'gratuito');

  const [form, setForm] = useState({ negocio: '', email: '', password: '', confirmar: '', acepta: false });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (e) => {
    const { name, type, checked, value } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrores((er) => ({ ...er, [name]: null }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    const nuevos = {
      negocio: validarNegocio(form.negocio),
      email: validarCorreo(form.email),
      password: validarContrasena(form.password),
      confirmar: form.confirmar !== form.password ? 'Las contraseñas no coinciden.' : null,
      acepta: form.acepta ? null : 'Debes aceptar la política de privacidad para crear tu cuenta.',
    };
    setErrores(nuevos);
    setErrorGeneral('');
    if (Object.values(nuevos).some(Boolean)) return;

    setEnviando(true);
    try {
      await registrar({ negocio: form.negocio.trim(), email: form.email.trim(), password: form.password });
      navigate(planElegido ? `/app/plan?seleccion=${planElegido.id}` : '/app', { replace: true });
    } catch (err) {
      setErrorGeneral(err.message);
      setEnviando(false);
    }
  };

  return (
    <AuthLayout
      titulo="Crea tu cuenta"
      subtitulo="Empieza gratis con 30 productos al mes. No necesitas tarjeta."
      pie={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="auth__link">
            Inicia sesión
          </Link>
        </>
      }
    >
      {planElegido && (
        <div className="auth__plan">
          <span>
            Elegiste el plan <strong>{planElegido.name}</strong> ({planElegido.price} al mes).
          </span>
          <span>Lo activas después de crear tu cuenta.</span>
        </div>
      )}

      <form className="auth__form" onSubmit={enviar} noValidate>
        {errorGeneral && <Alert tipo="error">{errorGeneral}</Alert>}

        <Field
          label="Nombre de tu negocio"
          name="negocio"
          autoComplete="organization"
          value={form.negocio}
          onChange={cambiar}
          error={errores.negocio}
          autoFocus
        />
        <Field
          label="Correo"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={form.email}
          onChange={cambiar}
          error={errores.email}
        />
        <Field
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={cambiar}
          error={errores.password}
          hint="Mínimo 8 caracteres, con letras y números."
        />
        <Field
          label="Repite la contraseña"
          name="confirmar"
          type="password"
          autoComplete="new-password"
          value={form.confirmar}
          onChange={cambiar}
          error={errores.confirmar}
        />

        <label className="auth__consent">
          <input type="checkbox" name="acepta" checked={form.acepta} onChange={cambiar} />
          <span>
            Acepto la{' '}
            <Link to="/privacidad" target="_blank">
              política de privacidad
            </Link>{' '}
            y el tratamiento de mis datos para prestar el servicio.
          </span>
        </label>
        {errores.acepta && <p className="auth__consent-error">{errores.acepta}</p>}

        <Button type="submit" size="lg" block disabled={enviando}>
          {enviando ? <Spinner size={18} label="Creando cuenta" /> : null}
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </Button>
      </form>
    </AuthLayout>
  );
}
