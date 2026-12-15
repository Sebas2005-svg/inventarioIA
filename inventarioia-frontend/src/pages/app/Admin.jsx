import { useEffect, useState } from 'react';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import { api } from '../../services/api';
import { numero } from '../../lib/formato';
import './app.css';
import './Admin.css';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const tonoCuota = (p) => (p >= 90 ? 'rojo' : p >= 70 ? 'amarillo' : 'verde');
const pct = (n) => `${n.toLocaleString('es-CL', { maximumFractionDigits: 1 })} %`;

/**
 * HU-23 · Consumo de la API de IA por usuario en el mes en curso:
 * solicitudes, filas procesadas y porcentaje de la cuota diaria.
 * Una cuenta sin permisos ve el acceso denegado.
 */
export default function Admin() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [exportando, setExportando] = useState(null);

  const exportar = async (formato) => {
    setExportando(formato);
    try {
      await api.adminExportar(formato);
    } catch (e) {
      setError(e);
    } finally {
      setExportando(null);
    }
  };

  const cargar = async () => {
    setCargando(true);
    try {
      setDatos(await api.consumoAdmin());
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  if (error?.status === 403) {
    return (
      <div className="card vacio">
        <div className="vacio__icon admin__denegado">
          <Icon name="shield" size={26} />
        </div>
        <h2>Acceso denegado</h2>
        <p>{error.message}</p>
        <Button to="/login" variant="secondary">
          Ingresar con otra cuenta
        </Button>
      </div>
    );
  }

  if (!datos) {
    return error ? (
      <Alert tipo="error">{error.message}</Alert>
    ) : (
      <div className="cargando-pagina">
        <Spinner size={28} />
      </div>
    );
  }

  const [anio, mes] = datos.mes.split('-').map(Number);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Consumo de IA</h1>
          <p>
            Consumo de la API de IA en {MESES[mes - 1]} {anio}. Cuota diaria configurada: {numero(datos.cuotaDiaria)}{' '}
            solicitudes.
          </p>
        </div>
        <div className="page-head__actions">
          <Button variant="secondary" onClick={cargar} disabled={cargando}>
            {cargando ? <Spinner size={16} /> : <Icon name="refresh" size={18} />}
            Actualizar
          </Button>
          <Button variant="secondary" onClick={() => exportar('csv')} disabled={Boolean(exportando)}>
            {exportando === 'csv' ? <Spinner size={16} /> : <Icon name="download" size={18} />}
            Exportar CSV
          </Button>
          <Button onClick={() => exportar('xlsx')} disabled={Boolean(exportando)}>
            {exportando === 'xlsx' ? <Spinner size={16} /> : <Icon name="download" size={18} />}
            Exportar Excel
          </Button>
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-card__label">Solicitudes del mes</div>
          <div className="stat-card__value">{numero(datos.total.solicitudesMes)}</div>
          <div className="stat-card__hint">{numero(datos.usuarios.length)} usuarios registrados</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Filas procesadas del mes</div>
          <div className="stat-card__value">{numero(datos.total.filasMes)}</div>
          <div className="stat-card__hint">Fichas generadas con éxito</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Cuota diaria usada hoy</div>
          <div className="stat-card__value">{pct(datos.total.porcentajeCuotaDiaria)}</div>
          <ProgressBar
            valor={datos.total.porcentajeCuotaDiaria}
            max={100}
            tono={tonoCuota(datos.total.porcentajeCuotaDiaria)}
            label="Cuota diaria usada"
          />
          <div className="stat-card__hint">
            {numero(datos.total.solicitudesHoy)} de {numero(datos.cuotaDiaria)} solicitudes
          </div>
        </div>
      </div>

      <section className="card">
        <div className="card__head">
          <h2 className="card__title">Consumo por usuario</h2>
        </div>
        <div className="tabla-wrap">
          <table className="tabla">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Plan</th>
                <th className="num">Solicitudes del mes</th>
                <th className="num">Filas procesadas</th>
                <th>Cuota diaria (hoy)</th>
              </tr>
            </thead>
            <tbody>
              {datos.usuarios.map((u) => (
                <tr key={u.uid}>
                  <td>
                    <div className="admin__usuario">
                      <strong>{u.negocio || '—'}</strong>
                      <span>{u.email}</span>
                    </div>
                  </td>
                  <td>{u.plan}</td>
                  <td className="num">{numero(u.solicitudesMes)}</td>
                  <td className="num">
                    {numero(u.filasMes)} <span className="admin__de">/ {numero(u.limite)}</span>
                  </td>
                  <td>
                    <div className="admin__cuota">
                      <ProgressBar
                        valor={u.porcentajeCuotaDiaria}
                        max={100}
                        tono={tonoCuota(u.porcentajeCuotaDiaria)}
                        label={`Cuota diaria de ${u.email}`}
                      />
                      <span>{pct(u.porcentajeCuotaDiaria)}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
