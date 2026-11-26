import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import { api } from '../../services/api';
import { validarArchivo } from '../../lib/validacion';
import { COLUMNAS_OBLIGATORIAS, COLUMNAS_OPCIONALES, LIMITES_ARCHIVO } from '../../config';
import './app.css';
import './CargarProductos.css';

/** HU-05, HU-06 y HU-07 · Descarga de plantilla, carga y validación del archivo. */
export default function CargarProductos() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [archivo, setArchivo] = useState(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  const [descargando, setDescargando] = useState(false);

  const plantilla = async () => {
    setDescargando(true);
    try {
      await api.descargarPlantilla();
    } catch (e) {
      setError(e.message);
    } finally {
      setDescargando(false);
    }
  };

  const elegir = (f) => {
    if (!f) return;
    const err = validarArchivo(f);
    setError(err || '');
    setArchivo(err ? null : f);
  };

  const subir = async () => {
    if (!archivo) return;
    setSubiendo(true);
    setError('');
    try {
      const lote = await api.crearLote(archivo);
      navigate(`/app/lotes/${lote.id}`);
    } catch (e) {
      setError(e.message);
      setSubiendo(false);
    }
  };

  const soltar = (e) => {
    e.preventDefault();
    setArrastrando(false);
    elegir(e.dataTransfer.files?.[0]);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Cargar productos</h1>
          <p>
            Sube tu catálogo en Excel o CSV. Revisamos el archivo antes de generar nada, para que solo uses filas con
            datos completos.
          </p>
        </div>
      </div>

      <div className="cargar">
        <section className="card cargar__paso">
          <span className="cargar__num">1</span>
          <div className="cargar__cuerpo">
            <h2 className="card__title">Prepara tu archivo</h2>
            <p className="cargar__texto">
              Usa nuestra plantilla o adapta tu propia planilla. La primera fila debe tener los nombres de las
              columnas.
            </p>
            <div className="cargar__cols">
              <div>
                <h3>Obligatorias</h3>
                <ul>
                  {COLUMNAS_OBLIGATORIAS.map((c) => (
                    <li key={c}>
                      <code>{c}</code>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Opcionales</h3>
                <ul>
                  {COLUMNAS_OPCIONALES.map((c) => (
                    <li key={c}>
                      <code>{c}</code>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Button variant="secondary" onClick={plantilla} disabled={descargando}>
              {descargando ? <Spinner size={16} /> : <Icon name="download" size={18} />}
              Descargar plantilla
            </Button>
          </div>
        </section>

        <section className="card cargar__paso">
          <span className="cargar__num">2</span>
          <div className="cargar__cuerpo">
            <h2 className="card__title">Sube tu catálogo</h2>
            <p className="cargar__texto">
              Archivos .xlsx o .csv, hasta {LIMITES_ARCHIVO.maxFilas} productos y 5 MB por carga.
            </p>

            <div
              className={`dropzone ${arrastrando ? 'is-over' : ''} ${archivo ? 'has-file' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setArrastrando(true);
              }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={soltar}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                className="sr-only"
                id="archivo"
                onChange={(e) => {
                  elegir(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              {archivo ? (
                <div className="dropzone__file">
                  <div className="dropzone__file-icon">
                    <Icon name="file" size={24} />
                  </div>
                  <div className="dropzone__file-info">
                    <strong>{archivo.name}</strong>
                    <span>{(archivo.size / 1024).toFixed(0)} KB</span>
                  </div>
                  <button
                    className="dropzone__quitar"
                    onClick={() => setArchivo(null)}
                    aria-label="Quitar archivo"
                    disabled={subiendo}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
              ) : (
                <label htmlFor="archivo" className="dropzone__vacio">
                  <span className="dropzone__icon">
                    <Icon name="upload" size={26} />
                  </span>
                  <strong>Arrastra tu archivo aquí</strong>
                  <span>
                    o <u>haz clic para elegirlo</u> desde tu computador
                  </span>
                </label>
              )}
            </div>

            {error && (
              <Alert tipo="error" className="cargar__error">
                {error}
              </Alert>
            )}

            <div className="cargar__acciones">
              <Button size="lg" onClick={subir} disabled={!archivo || subiendo}>
                {subiendo ? <Spinner size={18} /> : <Icon name="arrowRight" size={18} />}
                {subiendo ? 'Revisando tu archivo…' : 'Revisar archivo'}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
