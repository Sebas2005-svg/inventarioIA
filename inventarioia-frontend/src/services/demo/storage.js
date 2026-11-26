/**
 * Almacenamiento del MODO DEMOSTRACIÓN.
 * Guarda datos en localStorage del navegador. Solo se usa mientras no
 * existan Firebase ni el backend; nunca se usa en producción.
 */
const PREFIX = 'inventarioia.demo.';

export function leer(clave, porDefecto = null) {
  try {
    const raw = localStorage.getItem(PREFIX + clave);
    return raw ? JSON.parse(raw) : porDefecto;
  } catch {
    return porDefecto;
  }
}

export function guardar(clave, valor) {
  try {
    localStorage.setItem(PREFIX + clave, JSON.stringify(valor));
  } catch {
    /* almacenamiento lleno o bloqueado: se ignora en modo demo */
  }
}

export function borrar(clave) {
  try {
    localStorage.removeItem(PREFIX + clave);
  } catch {
    /* sin acción */
  }
}

export function nuevoId(prefijo = '') {
  const rnd = crypto.getRandomValues(new Uint32Array(2));
  return prefijo + Date.now().toString(36) + rnd[0].toString(36) + rnd[1].toString(36);
}

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
