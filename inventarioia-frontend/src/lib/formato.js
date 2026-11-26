const fechaFmt = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
const horaFmt = new Intl.DateTimeFormat('es-CL', { hour: '2-digit', minute: '2-digit' });
const numFmt = new Intl.NumberFormat('es-CL');

export const fecha = (t) => (t ? fechaFmt.format(new Date(t)) : '—');
export const fechaHora = (t) => (t ? `${fechaFmt.format(new Date(t))}, ${horaFmt.format(new Date(t))}` : '—');
export const numero = (n) => numFmt.format(n ?? 0);

export function duracion(ms) {
  if (ms == null) return '—';
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}

/** Estados del lote (HU-08): en cola, procesando, completado o con errores. */
export const ESTADOS_LOTE = {
  validado: { texto: 'Por procesar', tono: 'neutral' },
  en_cola: { texto: 'En cola', tono: 'azul' },
  procesando: { texto: 'Procesando', tono: 'azul' },
  completado: { texto: 'Completado', tono: 'verde' },
  con_errores: { texto: 'Con errores', tono: 'amarillo' },
};

export const enProceso = (estado) => estado === 'en_cola' || estado === 'procesando';

export function saludo() {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}
