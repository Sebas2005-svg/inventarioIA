/**
 * Validación del archivo cargado (HU-06, HU-07, RNF-07).
 * Detecta columnas obligatorias faltantes y separa las filas válidas de las
 * que tienen campos vacíos, indicando el número de fila tal como aparece en Excel.
 */
import { COLUMNAS_OBLIGATORIAS, LIMITES } from '../config.js';
import { ApiError } from '../lib/errores.js';

export function validarArchivo({ nombre, bytes }) {
  const n = String(nombre || '').toLowerCase();
  if (!LIMITES.extensiones.some((ext) => n.endsWith(ext))) {
    throw new ApiError('Formato no permitido. Carga un archivo .xlsx o .csv.', 400);
  }
  if (!bytes) throw new ApiError('El archivo está vacío.', 400);
  if (bytes > LIMITES.maxBytes) {
    throw new ApiError('El archivo supera el límite de 5 MB. Divide tu catálogo en varias cargas.', 413);
  }
}

export function validarContenido({ columnas, filas }) {
  if (!columnas.length || !filas.length) {
    throw new ApiError(
      'No encontramos productos en el archivo. Revisa que la primera fila tenga los nombres de las columnas.',
      422
    );
  }
  const claves = columnas.map((c) => c.clave);
  const faltantes = COLUMNAS_OBLIGATORIAS.filter((c) => !claves.includes(c));
  if (faltantes.length) {
    throw new ApiError(
      `Faltan columnas obligatorias: ${faltantes.join(', ')}. Descarga la plantilla para ver el formato.`,
      422,
      { columnasFaltantes: faltantes }
    );
  }
  if (filas.length > LIMITES.maxFilas) {
    throw new ApiError(
      `El archivo tiene ${filas.length} productos y el límite es de ${LIMITES.maxFilas} por carga. Divídelo en varias cargas.`,
      422
    );
  }

  const filasValidas = [];
  const filasConError = [];
  filas.forEach((fila) => {
    const vacios = COLUMNAS_OBLIGATORIAS.filter((c) => !String(fila.valores[c] ?? '').trim());
    if (vacios.length) filasConError.push({ numero: fila.numero, motivo: `Falta ${vacios.join(', ')}` });
    else filasValidas.push(fila.numero);
  });

  return { total: filas.length, filasValidas, filasConError };
}
