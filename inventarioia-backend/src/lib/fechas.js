/** Utilidades de fecha. Se usa la zona horaria de Chile para el mes y el día de consumo. */
const ZONA = 'America/Santiago';

const partes = (t) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date(t))
      .map((p) => [p.type, p.value])
  );

/** "2026-11" */
export const mesDe = (t = Date.now()) => {
  const p = partes(t);
  return `${p.year}-${p.month}`;
};

/** "2026-11-04" */
export const diaDe = (t = Date.now()) => {
  const p = partes(t);
  return `${p.year}-${p.month}-${p.day}`;
};

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
