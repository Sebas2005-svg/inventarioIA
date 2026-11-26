import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Alert from '../../components/ui/Alert';
import Field from '../../components/ui/Field';
import Spinner from '../../components/ui/Spinner';
import FichaCard from '../../components/app/FichaCard';
import { api, LimiteError } from '../../services/api';
import { useUso } from '../../context/UsoContext';
import './app.css';
import './FichaIndividual.css';

const VACIO = {
  nombre_producto: '',
  categoria_rubro: '',
  caracteristicas: '',
  material: '',
  origen: '',
  precio: '',
  publico_objetivo: '',
  palabras_clave: '',
};

const OBLIGATORIOS = {
  nombre_producto: 'Ingresa el nombre del producto.',
  categoria_rubro: 'Ingresa la categoría o rubro.',
  caracteristicas: 'Ingresa al menos una característica.',
};

/**
 * HU-14 · Ficha de un producto sin cargar un archivo.
 * HU-15 · Si faltan datos obligatorios, el envío se bloquea y los campos se resaltan en rojo.
 */
export default function FichaIndividual() {
  const { uso, refrescar } = useUso();
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState('');
  const [sinFilas, setSinFilas] = useState(false);
  const [ficha, setFicha] = useState(null);

  const cambiar = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errores[name]) setErrores((er) => ({ ...er, [name]: null }));
  };

  const generar = async (e) => {
    e.preventDefault();
    const nuevos = Object.fromEntries(
      Object.entries(OBLIGATORIOS).map(([k, msg]) => [k, form[k].trim() ? null : msg])
    );
    setErrores(nuevos);
    setError('');
    setSinFilas(false);
    if (Object.values(nuevos).some(Boolean)) {
      document.querySelector(`[name="${Object.keys(nuevos).find((k) => nuevos[k])}"]`)?.focus();
      return;
    }

    setGenerando(true);
    try {
      const valores = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
      setFicha(await api.generarFichaIndividual(valores));
      refrescar();
    } catch (ex) {
      if (ex instanceof LimiteError) setSinFilas(true);
      else setError(ex.message);
    } finally {
      setGenerando(false);
    }
  };

  const otra = () => {
    setFicha(null);
    setForm(VACIO);
    setErrores({});
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Ficha individual</h1>
          <p>¿Solo necesitas un producto? Completa sus datos y genera la ficha sin preparar un archivo.</p>
        </div>
        {uso && (
          <span className="individual__uso">
            Usa 1 fila · te quedan <strong>{uso.disponibles}</strong>
          </span>
        )}
      </div>

      <div className="individual">
        <form className="card individual__form" onSubmit={generar} noValidate>
          <h2 className="card__title">Datos del producto</h2>

          {sinFilas && (
            <Alert tipo="aviso" titulo="Alcanzaste el límite de tu plan">
              No se generó la ficha. <Link to="/app/plan">Cambia de plan</Link> para seguir generando este mes.
            </Alert>
          )}
          {error && <Alert tipo="error">{error}</Alert>}

          <Field label="Nombre del producto *" name="nombre_producto" value={form.nombre_producto} onChange={cambiar} error={errores.nombre_producto} placeholder="Audífonos inalámbricos over-ear" />
          <Field label="Categoría o rubro *" name="categoria_rubro" value={form.categoria_rubro} onChange={cambiar} error={errores.categoria_rubro} placeholder="Tecnología / Audio" />
          <Field
            as="textarea"
            label="Características *"
            name="caracteristicas"
            value={form.caracteristicas}
            onChange={cambiar}
            error={errores.caracteristicas}
            hint="Sepáralas con comas."
            placeholder="Bluetooth 5.3, 30 h de batería, cancelación de ruido"
            rows={3}
          />

          <details className="individual__mas">
            <summary>Datos opcionales (mejoran el resultado)</summary>
            <div className="individual__grid">
              <Field label="Material" name="material" value={form.material} onChange={cambiar} />
              <Field label="Origen" name="origen" value={form.origen} onChange={cambiar} />
              <Field label="Precio" name="precio" value={form.precio} onChange={cambiar} inputMode="numeric" hint="No se publica; orienta el tono." />
              <Field label="Público objetivo" name="publico_objetivo" value={form.publico_objetivo} onChange={cambiar} />
            </div>
            <Field label="Palabras clave" name="palabras_clave" value={form.palabras_clave} onChange={cambiar} hint="Para el título SEO, separadas por comas." />
          </details>

          <div className="individual__acciones">
            <Button type="submit" size="lg" disabled={generando}>
              {generando ? <Spinner size={18} /> : <Icon name="sparkles" size={18} />}
              {generando ? 'Generando…' : 'Generar'}
            </Button>
          </div>
        </form>

        <section className="individual__resultado">
          {ficha ? (
            <>
              <FichaCard
                ficha={{ ...ficha, numero: 0 }}
                etiqueta="Resultado"
                abiertaInicial
                onGuardar={(id, cambios) => api.editarFichaIndividual(id, cambios)}
                onActualizada={(f) => setFicha(f)}
              />
              <div className="individual__otra">
                <Button variant="secondary" onClick={otra}>
                  Generar otra ficha
                </Button>
                <Link to="/app/productos">Ver todas mis fichas</Link>
              </div>
            </>
          ) : (
            <div className="individual__vacio">
              <Icon name="sparkles" size={28} />
              <p>Aquí aparecerá el título SEO, la descripción y las etiquetas de tu producto.</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
