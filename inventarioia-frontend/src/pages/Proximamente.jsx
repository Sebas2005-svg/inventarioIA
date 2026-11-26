import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';

/**
 * Página temporal para las rutas que aún no se construyen
 * (login, registro, recuperar contraseña, legales, panel).
 */
export default function Proximamente({ title }) {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--green-50)',
        textAlign: 'center',
      }}
    >
      <div style={{ display: 'grid', justifyItems: 'center', gap: 20 }}>
        <Logo />
        <h1 style={{ fontSize: 32 }}>{title}</h1>
        <p style={{ color: 'var(--muted)', maxWidth: 420 }}>
          Esta sección está en construcción. Vuelve pronto.
        </p>
        <Button to="/" variant="secondary">
          Volver al inicio
        </Button>
      </div>
    </main>
  );
}
