import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/auth/AuthLayout';
import Field from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { validarCorreo } from '../../lib/formularios';

/**
 * HU-04 · Recuperación de contraseña mediante enlace al correo.
 * El mensaje de confirmación es el mismo exista o no la cuenta,
 * para no revelar qué correos están registrados.
 */
export default function Recuperar() {
  const { recuperarContrasena } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    const err = validarCorreo(email);
    setError(err || '');
    if (err) return;
    setEnviando(true);
    try {
      await recuperarContrasena(email.trim());
      setEnviado(true);
    } catch (ex) {
      setError(ex.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthLayout
      titulo="Recupera tu contraseña"
      subtitulo="Te enviaremos un enlace para que definas una nueva contraseña."
      pie={
        <Link to="/login" className="auth__link">
          Volver a iniciar sesión
        </Link>
      }
    >
      {enviado ? (
        <div className="auth__form">
          <Alert tipo="exito" titulo="Revisa tu correo">
            Si existe una cuenta asociada a <strong>{email.trim()}</strong>, recibirás un enlace para restablecer tu
            contraseña. El enlace tiene una vigencia limitada; revisa también la carpeta de spam.
          </Alert>
          <Button variant="secondary" size="lg" block onClick={() => setEnviado(false)}>
            Enviar de nuevo
          </Button>
        </div>
      ) : (
        <form className="auth__form" onSubmit={enviar} noValidate>
          <Field
            label="Correo de tu cuenta"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
            error={error}
            autoFocus
          />
          <Button type="submit" size="lg" block disabled={enviando}>
            {enviando ? <Spinner size={18} label="Enviando" /> : null}
            {enviando ? 'Enviando…' : 'Enviar enlace'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
