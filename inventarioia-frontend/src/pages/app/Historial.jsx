import { useMemo, useState } from 'react';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import TablaLotes from '../../components/app/TablaLotes';
import { useLotes } from '../../hooks/useLotes';
import './app.css';
import './Historial.css';

const filtros = [
  { id: 'todos', texto: 'Todos' },
  { id: 'completado', texto: 'Completados' },
  { id: 'con_errores', texto: 'Con errores' },
  { id: 'proceso', texto: 'En proceso' },
];

/** HU-18 · Historial de cargas de los últimos 90 días. */
export default function Historial() {
  const { lotes, error, setError } = useLotes();
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  const visibles = useMemo(() => {
    if (!lotes) return [];
    const q = busqueda.trim().toLowerCase();
    return lotes.filter((l) => {
      const okFiltro =
        filtro === 'todos' ||
        (filtro === 'proceso' ? ['en_cola', 'procesando', 'validado'].includes(l.estado) : l.estado === filtro);
      return okFiltro && (!q || l.nombreArchivo.toLowerCase().includes(q));
    });
  }, [lotes, filtro, busqueda]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Historial de cargas</h1>
          <p>
            Tus archivos de los últimos 90 días. Puedes volver a descargarlos en Excel o exportarlos en CSV. Pasado ese
            plazo se eliminan automáticamente.
          </p>
        </div>
        <div className="page-head__actions">
          <Button to="/app/cargar">
            <Icon name="upload" size={18} /> Nueva carga
          </Button>
        </div>
      </div>

      <section className="card">
        <div className="historial__filtros">
          <div className="historial__chips" role="group" aria-label="Filtrar por estado">
            {filtros.map((f) => (
              <button
                key={f.id}
                className={`chip ${filtro === f.id ? 'is-active' : ''}`}
                aria-pressed={filtro === f.id}
                onClick={() => setFiltro(f.id)}
              >
                {f.texto}
              </button>
            ))}
          </div>
          <label className="historial__buscar">
            <Icon name="search" size={18} />
            <span className="sr-only">Buscar por nombre de archivo</span>
            <input
              type="search"
              placeholder="Buscar archivo"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>
        </div>

        {error && (
          <Alert tipo="error" className="historial__error">
            {error}{' '}
            <button className="link-btn" onClick={() => setError('')}>
              Cerrar
            </button>
          </Alert>
        )}

        {!lotes ? (
          <div className="cargando-pagina">
            <Spinner size={28} />
          </div>
        ) : visibles.length === 0 ? (
          <div className="vacio">
            <div className="vacio__icon">
              <Icon name="history" size={26} />
            </div>
            <h2>{lotes.length ? 'No hay resultados' : 'Tu historial está vacío'}</h2>
            <p>
              {lotes.length
                ? 'No encontramos cargas con ese filtro o nombre.'
                : 'Cuando cargues tu primer archivo, aparecerá aquí.'}
            </p>
            {!lotes.length && <Button to="/app/cargar">Cargar productos</Button>}
          </div>
        ) : (
          <TablaLotes lotes={visibles} onError={setError} />
        )}
      </section>
    </>
  );
}
