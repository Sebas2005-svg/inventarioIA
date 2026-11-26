import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import FichaCard from '../../components/app/FichaCard';
import { api } from '../../services/api';
import { fecha, numero } from '../../lib/formato';
import './app.css';
import './Historial.css';

/** HU-19 · Historial de productos generados (últimos 90 días), con búsqueda por nombre. */
export default function Productos() {
  const [busqueda, setBusqueda] = useState('');
  const [fichas, setFichas] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    const t = setTimeout(async () => {
      try {
        const r = await api.listarProductos(busqueda);
        if (vigente) setFichas(r);
      } catch (e) {
        if (vigente) setError(e.message);
      }
    }, 250);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [busqueda]);

  const guardar = (f) => (id, cambios) =>
    f.origen === 'individual' ? api.editarFichaIndividual(id, cambios) : api.editarFicha(f.loteId, id, cambios);

  const actualizar = (f) => setFichas((lista) => lista.map((x) => (x.id === f.id ? { ...x, ...f } : x)));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Mis fichas</h1>
          <p>Todas las fichas que generaste en los últimos 90 días, de la más reciente a la más antigua.</p>
        </div>
        <div className="page-head__actions">
          <Button to="/app/ficha" variant="secondary">
            <Icon name="bolt" size={18} /> Ficha individual
          </Button>
        </div>
      </div>

      <section className="card">
        <div className="historial__filtros">
          <label className="historial__buscar historial__buscar--ancho">
            <Icon name="search" size={18} />
            <span className="sr-only">Buscar por nombre de producto</span>
            <input
              type="search"
              placeholder="Buscar por nombre de producto"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>
          {fichas && <span className="productos__total">{numero(fichas.length)} fichas</span>}
        </div>

        {error && <Alert tipo="error">{error}</Alert>}

        {!fichas ? (
          <div className="cargando-pagina">
            <Spinner size={28} />
          </div>
        ) : fichas.length === 0 ? (
          <div className="vacio">
            <div className="vacio__icon">
              <Icon name="search" size={26} />
            </div>
            <h2>{busqueda.trim() ? 'No hay resultados' : 'Aún no tienes fichas'}</h2>
            <p>
              {busqueda.trim()
                ? `No encontramos productos con «${busqueda.trim()}».`
                : 'Las fichas que generes desde un archivo o de forma individual aparecerán aquí.'}
            </p>
          </div>
        ) : (
          <div className="fichas">
            {fichas.map((f) => (
              <FichaCard
                key={f.id}
                ficha={f}
                etiqueta={fecha(f.terminada)}
                onGuardar={guardar(f)}
                onActualizada={actualizar}
                extra={
                  <p className="productos__origen">
                    <Icon name={f.origen === 'individual' ? 'bolt' : 'file'} size={14} />
                    {f.origen === 'individual' ? (
                      'Ficha individual'
                    ) : (
                      <>
                        Desde <Link to={`/app/lotes/${f.loteId}`}>{f.nombreArchivo}</Link> · fila {f.numero}
                      </>
                    )}
                  </p>
                }
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
