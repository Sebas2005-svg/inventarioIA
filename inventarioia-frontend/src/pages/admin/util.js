/** Utilidades de formato del panel de administración. */
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const pesos = (n) => `$${(n ?? 0).toLocaleString('es-CL')}`;

export const segundos = (ms) => (ms == null ? '—' : `${(ms / 1000).toLocaleString('es-CL', { maximumFractionDigits: 1 })} s`);

export const porcentaje = (n) => `${(n ?? 0).toLocaleString('es-CL', { maximumFractionDigits: 1 })} %`;

/** "hace 5 min", "hace 3 días" o la fecha. */
export function haceCuanto(t) {
  if (!t) return 'Nunca';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'Hace un momento';
  if (s < 3600) return `Hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `Hace ${Math.round(s / 3600)} h`;
  if (s < 86400 * 30) return `Hace ${Math.round(s / 86400)} días`;
  return new Date(t).toLocaleDateString('es-CL');
}
