import { useEffect, useState } from 'react';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { api } from '../../services/api';
import { fechaHora } from '../../lib/formato';
import '../app/app.css';
import './admin.css';

const TONOS = {
  'Suspender cuenta': 'rojo',
  'Reactivar cuenta': 'verde',
  'Cambiar plan': 'azul',
  'Reiniciar contador del mes': 'amarillo',
  'Reprocesar lote': 'azul',
  'Exportar consumo': 'neutral',
};

/** Registro de auditoría: cada acción del administrador, con fecha, autor y detalle. */
export default function Auditoria() {
  const [log, setLog] = useState(null);
  const [error, setError] = useState('');

  const cargar = async () => {
    try {
      setLog(await api.adminAuditoria());
      setError('');
    } catch (e) {
      setError(e.message);
      setLog((x) => x ?? []);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  if (!log) {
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
          <h1>Registro de auditoría</h1>
          <p>Últimas 100 acciones realizadas desde el panel de administración.</p>
        </div>
        <div className="page-head__actions">
          <Button variant="secondary" onClick={cargar}>
            <Icon name="refresh" size={18} />
            Actualizar
          </Button>
        </div>
      </div>

      {error && <Alert tipo="error">{error}</Alert>}

      <section className="card">
        <div className="card__head">
          <h2 className="card__title">Acciones recientes</h2>
          <span className="adm-nota">{log.length} registradas</span>
        </div>
        {log.length ? (
          <div className="tabla-wrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Acción</th>
                  <th>Cliente afectado</th>
                  <th>Detalle</th>
                  <th>Realizada por</th>
                </tr>
              </thead>
              <tbody>
                {log.map((a) => (
                  <tr key={a.id}>
                    <td>{fechaHora(a.fecha)}</td>
                    <td>
                      <Badge tono={TONOS[a.accion] || 'neutral'}>{a.accion}</Badge>
                    </td>
                    <td>{a.objetivo || '—'}</td>
                    <td className="adm-detalle">{a.detalle || '—'}</td>
                    <td className="adm-detalle">{a.admin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="adm-nota">Todavía no hay acciones registradas.</p>
        )}
      </section>
    </>
  );
}
