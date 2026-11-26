/**
 * Lector de CSV sin dependencias.
 * - Detecta el separador (coma o punto y coma; Excel en español usa «;»).
 * - Respeta comillas dobles, comillas escapadas ("") y saltos de línea dentro de comillas.
 * - Quita el BOM de UTF-8 si existe.
 */
export function detectarSeparador(texto) {
  const primera = texto.split(/\r?\n/, 1)[0] || '';
  const contar = (c) => primera.split(c).length - 1;
  const candidatos = [';', ',', '\t'];
  return candidatos.reduce((mejor, c) => (contar(c) > contar(mejor) ? c : mejor), ',');
}

export function parsearCsv(texto) {
  const t = texto.replace(/^﻿/, '');
  const sep = detectarSeparador(t);
  const filas = [];
  let fila = [];
  let campo = '';
  let enComillas = false;

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (enComillas) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          enComillas = false;
        }
      } else {
        campo += c;
      }
    } else if (c === '"') {
      enComillas = true;
    } else if (c === sep) {
      fila.push(campo);
      campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = '';
    } else {
      campo += c;
    }
  }
  if (campo !== '' || fila.length) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas;
}

const escapar = (v, sep) => {
  const s = v == null ? '' : String(v);
  return /["\r\n]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Genera un CSV (con BOM para que Excel respete las tildes). */
export function generarCsv(filas, sep = ';') {
  return '﻿' + filas.map((f) => f.map((v) => escapar(v, sep)).join(sep)).join('\r\n');
}

/**
 * Convierte el contenido de un archivo a texto.
 * Excel en Windows suele guardar los CSV en ANSI (windows-1252) en vez de UTF-8;
 * si el contenido no es UTF-8 válido, se interpreta como windows-1252 para no perder las tildes.
 */
export function decodificarTexto(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
