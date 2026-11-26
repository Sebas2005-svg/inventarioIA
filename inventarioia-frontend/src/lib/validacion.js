/**
 * Validación del archivo cargado (HU-06, HU-07, RNF-07).
 * Replica en el navegador la regla del backend (validacion.js del informe):
 * informa columnas faltantes y separa filas válidas de filas con campos vacíos.
 */
import { COLUMNAS_OBLIGATORIAS, LIMITES_ARCHIVO } from '../config';

const mb = (bytes) => (bytes / (1024 * 1024)).toFixed(1).replace('.', ',');

/** Revisión previa a la lectura: extensión y tamaño. Devuelve un mensaje o null. */
export function validarArchivo(archivo) {
  const nombre = archivo.name.toLowerCase();
  if (!LIMITES_ARCHIVO.extensiones.some((ext) => nombre.endsWith(ext))) {
    return 'Formato no permitido. Carga un archivo .xlsx o .csv.';
  }
  if (archivo.size > LIMITES_ARCHIVO.maxBytes) {
    return `El archivo pesa ${mb(archivo.size)} MB y el límite es de 5 MB. Divide tu catálogo en varias cargas.`;
  }
  if (archivo.size === 0) return 'El archivo está vacío.';
  return null;
}

/** Revisión del contenido ya leído. */
export function validarContenido({ columnas, filas }) {
  const claves = columnas.map((c) => c.clave);
  const columnasFaltantes = COLUMNAS_OBLIGATORIAS.filter((c) => !claves.includes(c));

  if (!columnas.length || !filas.length) {
    return { error: 'No encontramos productos en el archivo. Revisa que la primera fila tenga los nombres de las columnas.' };
  }
  if (columnasFaltantes.length) {
    return {
      error: `Faltan columnas obligatorias: ${columnasFaltantes.join(', ')}. Descarga la plantilla para ver el formato.`,
      columnasFaltantes,
    };
  }
  if (filas.length > LIMITES_ARCHIVO.maxFilas) {
    return {
      error: `El archivo tiene ${filas.length} productos y el límite es de ${LIMITES_ARCHIVO.maxFilas} por carga. Divídelo en varias cargas.`,
    };
  }

  const filasValidas = [];
  const filasConError = [];
  filas.forEach((fila) => {
    const vacios = COLUMNAS_OBLIGATORIAS.filter((c) => !String(fila.valores[c] ?? '').trim());
    if (vacios.length) {
      filasConError.push({ numero: fila.numero, motivo: `Falta ${vacios.join(', ')}` });
    } else {
      filasValidas.push(fila.numero);
    }
  });

  return { error: null, total: filas.length, filasValidas, filasConError };
}
