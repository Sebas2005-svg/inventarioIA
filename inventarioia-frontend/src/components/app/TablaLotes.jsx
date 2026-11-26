import { useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import { api } from '../../services/api';
import { ESTADOS_LOTE, enProceso, fechaHora, numero } from '../../lib/formato';

/** Listado de cargas (Panel y Historial · HU-18, HU-24). */
export default function TablaLotes({ lotes, onError }) {
  const [descargando, setDescargando] = useState(null);

  const descargar = async (lote, formato) => {
    setDescargando(`${lote.id}-${formato}`);
    try {
      await api.descargarResultado(lote.id, formato);
    } catch (e) {
      onError?.(e.message);
    } finally {
      setDescargando(null);
    }
  };

  return (
    <div className="tabla-wrap">
      <table className="tabla">
        <thead>
          <tr>
            <th>Archivo</th>
            <th>Fecha</th>
            <th className="num">Productos</th>
            <th>Estado</th>
            <th>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {lotes.map((l) => {
            const estado = ESTADOS_LOTE[l.estado] || ESTADOS_LOTE.validado;
            const listo = l.estado === 'completado' || l.estado === 'con_errores';
            return (
              <tr key={l.id}>
                <td>
                  <Link to={`/app/lotes/${l.id}`} className="tabla__archivo">
                    <Icon name="file" size={18} />
                    {l.nombreArchivo}
                  </Link>
                </td>
                <td>{fechaHora(l.creado)}</td>
                <td className="num">
                  {listo ? `${numero(l.completadas)} de ${numero(l.totalFilas)}` : numero(l.totalFilas)}
                </td>
                <td>
                  <Badge tono={estado.tono}>
                    {estado.texto}
                    {enProceso(l.estado) ? ` · ${l.progreso}%` : ''}
                  </Badge>
                </td>
                <td>
                  <div className="tabla__acciones">
                    {listo && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => descargar(l, 'xlsx')}
                          disabled={descargando === `${l.id}-xlsx`}
                          title="Descargar Excel"
                        >
                          {descargando === `${l.id}-xlsx` ? <Spinner size={14} /> : <Icon name="download" size={16} />}
                          Excel
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => descargar(l, 'csv')}
                          disabled={descargando === `${l.id}-csv`}
                          title="Exportar CSV"
                        >
                          CSV
                        </Button>
                      </>
                    )}
                    <Button to={`/app/lotes/${l.id}`} variant="secondary" size="sm">
                      {l.estado === 'validado' ? 'Continuar' : 'Ver'}
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
