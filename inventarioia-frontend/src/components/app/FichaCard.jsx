import { useEffect, useRef, useState } from 'react';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Badge from '../ui/Badge';
import Field from '../ui/Field';
import Spinner from '../ui/Spinner';
import { api } from '../../services/api';
import './FichaCard.css';

const textoFicha = (f) => `${f.titulo_seo}\n\n${f.descripcion}\n\nEtiquetas: ${f.etiquetas.join(', ')}`;

/**
 * Ficha generada de un producto.
 * HU-16 · edición (Guardar / Cancelar) · HU-17 · copiar al portapapeles.
 */
export default function FichaCard({ loteId, ficha, onActualizada, abiertaInicial = false, onGuardar, etiqueta, extra }) {
  const [abierta, setAbierta] = useState(abiertaInicial);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState('');
  const textoRef = useRef(null);

  const lista = ficha.estado === 'completada';

  // Si la ficha termina de generarse mientras se ve la pantalla, se abre la primera.
  useEffect(() => {
    if (abiertaInicial && lista) setAbierta(true);
  }, [abiertaInicial, lista]);

  const editar = () => {
    setForm({ titulo_seo: ficha.titulo_seo, descripcion: ficha.descripcion, etiquetas: ficha.etiquetas.join(', ') });
    setErrores({});
    setEditando(true);
    setAbierta(true);
  };

  const guardar = async () => {
    const etiquetas = form.etiquetas
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);
    const nuevos = {
      titulo_seo: !form.titulo_seo.trim()
        ? 'El título no puede quedar vacío.'
        : form.titulo_seo.length > 70
          ? 'Usa un máximo de 70 caracteres.'
          : null,
      descripcion: form.descripcion.trim() ? null : 'La descripción no puede quedar vacía.',
      etiquetas: etiquetas.length ? null : 'Agrega al menos una etiqueta.',
    };
    setErrores(nuevos);
    if (Object.values(nuevos).some(Boolean)) return;

    setGuardando(true);
    try {
      const cambios = { titulo_seo: form.titulo_seo.trim(), descripcion: form.descripcion.trim(), etiquetas };
      const actualizada = onGuardar
        ? await onGuardar(ficha.id, cambios)
        : await api.editarFicha(loteId, ficha.id, cambios);
      onActualizada(actualizada);
      setEditando(false);
      mostrarAviso('Cambios guardados');
    } catch (e) {
      setErrores({ general: e.message });
    } finally {
      setGuardando(false);
    }
  };

  const mostrarAviso = (t) => {
    setAviso(t);
    setTimeout(() => setAviso(''), 2500);
  };

  const copiar = async () => {
    setAbierta(true);
    try {
      await navigator.clipboard.writeText(textoFicha(ficha));
      mostrarAviso('Ficha copiada al portapapeles');
    } catch {
      // HU-17 · si el navegador bloquea el portapapeles, se selecciona el texto para copiarlo a mano.
      requestAnimationFrame(() => {
        const sel = window.getSelection();
        const rango = document.createRange();
        rango.selectNodeContents(textoRef.current);
        sel.removeAllRanges();
        sel.addRange(rango);
      });
      mostrarAviso('Texto seleccionado: presiona Ctrl + C para copiarlo');
    }
  };

  return (
    <article className={`ficha ficha--${ficha.estado} ${abierta ? 'is-open' : ''}`}>
      <header className="ficha__head">
        <button
          className="ficha__toggle"
          onClick={() => !editando && setAbierta((v) => !v)}
          aria-expanded={abierta}
          disabled={!lista}
        >
          <span className="ficha__fila">{etiqueta ?? `Fila ${ficha.numero}`}</span>
          <span className="ficha__nombre">{ficha.nombre}</span>
          {ficha.editada && <Badge tono="azul">Editada</Badge>}
          {ficha.estado === 'pendiente' && (
            <span className="ficha__estado">
              <Spinner size={14} /> Generando
            </span>
          )}
          {ficha.estado === 'error' && <Badge tono="rojo">Error</Badge>}
          {lista && <Icon name="chevronDown" size={18} className="ficha__chev" />}
        </button>
      </header>

      {ficha.estado === 'error' && <p className="ficha__error">{ficha.error}</p>}

      {lista && abierta && (
        <div className="ficha__body">
          {extra}
          {editando ? (
            <div className="ficha__form">
              {errores.general && <p className="field__error">{errores.general}</p>}
              <Field
                label={`Título SEO (${form.titulo_seo.length}/70)`}
                value={form.titulo_seo}
                maxLength={90}
                onChange={(e) => setForm({ ...form, titulo_seo: e.target.value })}
                error={errores.titulo_seo}
              />
              <Field
                as="textarea"
                label="Descripción"
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                error={errores.descripcion}
              />
              <Field
                label="Etiquetas"
                hint="Sepáralas con comas."
                value={form.etiquetas}
                onChange={(e) => setForm({ ...form, etiquetas: e.target.value })}
                error={errores.etiquetas}
              />
              <div className="ficha__acciones">
                <Button variant="secondary" size="sm" onClick={() => setEditando(false)} disabled={guardando}>
                  Cancelar
                </Button>
                <Button size="sm" onClick={guardar} disabled={guardando}>
                  {guardando && <Spinner size={14} />}
                  Guardar
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div ref={textoRef} className="ficha__contenido">
                <div className="ficha__campo">
                  <span className="ficha__label">
                    Título SEO <em>{ficha.titulo_seo.length}/70</em>
                  </span>
                  <p className="ficha__titulo">{ficha.titulo_seo}</p>
                </div>
                <div className="ficha__campo">
                  <span className="ficha__label">Descripción</span>
                  <p>{ficha.descripcion}</p>
                </div>
                <div className="ficha__campo">
                  <span className="ficha__label">Etiquetas</span>
                  <div className="ficha__tags">
                    {ficha.etiquetas.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="ficha__acciones">
                <span className="ficha__aviso" role="status">
                  {aviso && (
                    <>
                      <Icon name="check" size={16} /> {aviso}
                    </>
                  )}
                </span>
                <Button variant="secondary" size="sm" onClick={editar}>
                  <Icon name="edit" size={16} /> Editar
                </Button>
                <Button size="sm" onClick={copiar}>
                  <Icon name="copy" size={16} /> Copiar
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </article>
  );
}
