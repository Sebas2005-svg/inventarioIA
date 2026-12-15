/**
 * Lectura y escritura de planillas en el navegador.
 * - .xlsx: biblioteca SheetJS (paquete «xlsx»).
 * - .csv: lector propio (src/lib/csv.js).
 *
 * En el modo demostración toda la lectura ocurre aquí. Con backend real,
 * el archivo se envía a la API y esta lógica solo se usa como vista previa.
 */
import * as XLSX from 'xlsx';
import { parsearCsv, generarCsv, decodificarTexto } from './csv';
import { COLUMNAS_OBLIGATORIAS, COLUMNAS_OPCIONALES, COLUMNAS_SALIDA } from '../config';

/** «Nombre Producto» → «nombre_producto» (sin tildes ni mayúsculas). */
export function normalizarColumna(nombre) {
  return String(nombre ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const esVacia = (fila) => fila.every((v) => String(v ?? '').trim() === '');

/**
 * Lee un archivo .xlsx o .csv.
 * @returns {{ columnas: {original:string, clave:string}[], filas: {numero:number, original:string[], valores:Object}[] }}
 *   `numero` es el número de fila tal como lo ve el usuario en Excel.
 */
export async function leerArchivo(archivo) {
  const esCsv = archivo.name.toLowerCase().endsWith('.csv');
  let matriz;

  if (esCsv) {
    matriz = parsearCsv(decodificarTexto(new Uint8Array(await archivo.arrayBuffer())));
  } else {
    const libro = XLSX.read(await archivo.arrayBuffer(), { type: 'array' });
    const hoja = libro.Sheets[libro.SheetNames[0]];
    matriz = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: '', raw: false, blankrows: true });
  }

  const idxEncabezado = matriz.findIndex((f) => !esVacia(f));
  if (idxEncabezado === -1) return { columnas: [], filas: [] };

  const encabezado = matriz[idxEncabezado];
  let ancho = encabezado.length;
  while (ancho > 0 && String(encabezado[ancho - 1] ?? '').trim() === '') ancho--;

  const columnas = encabezado.slice(0, ancho).map((c) => ({
    original: String(c ?? '').trim(),
    clave: normalizarColumna(c),
  }));

  const filas = [];
  matriz.slice(idxEncabezado + 1).forEach((f, i) => {
    const original = Array.from({ length: ancho }, (_, j) => String(f[j] ?? '').trim());
    if (esVacia(original)) return;
    const valores = {};
    columnas.forEach((c, j) => {
      valores[c.clave] = original[j];
    });
    filas.push({ numero: idxEncabezado + i + 2, original, valores });
  });

  return { columnas, filas };
}

function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Evita la inyección de fórmulas al abrir el archivo en Excel (OWASP CSV Injection). */
const neutralizar = (v) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : v);

/** HU-05 · Plantilla con columnas obligatorias, opcionales y una fila de ejemplo. */
export function descargarPlantilla() {
  const columnas = [...COLUMNAS_OBLIGATORIAS, ...COLUMNAS_OPCIONALES];
  const ejemplo = [
    'Audífonos inalámbricos over-ear',
    'Tecnología / Audio',
    'Bluetooth 5.3, 30 h de batería, cancelación de ruido',
    'Plástico ABS y cuero sintético',
    'Importado desde China',
    '39990',
    'Estudiantes y trabajo remoto',
    'audífonos bluetooth, cancelación de ruido',
  ];
  const hoja = XLSX.utils.aoa_to_sheet([columnas, ejemplo]);
  hoja['!cols'] = columnas.map((c) => ({ wch: Math.max(18, c.length + 4) }));

  const instrucciones = XLSX.utils.aoa_to_sheet([
    ['Columna', 'Obligatoria', 'Descripción'],
    ['nombre_producto', 'Sí', 'Nombre comercial del producto.'],
    ['categoria_rubro', 'Sí', 'Categoría o rubro; orienta el tono de la descripción.'],
    ['caracteristicas', 'Sí', 'Características técnicas separadas por coma.'],
    ['material', 'No', 'Material principal del producto.'],
    ['origen', 'No', 'País o lugar de origen o fabricación.'],
    ['precio', 'No', 'Precio de venta; no se publica, orienta el tono.'],
    ['publico_objetivo', 'No', 'Tipo de cliente al que se dirige el producto.'],
    ['palabras_clave', 'No', 'Palabras clave sugeridas para el título SEO.'],
    [],
    ['Límites: hasta 200 productos y 5 MB por archivo. Borra la fila de ejemplo antes de cargar.'],
  ]);
  instrucciones['!cols'] = [{ wch: 20 }, { wch: 12 }, { wch: 60 }];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, 'Productos');
  XLSX.utils.book_append_sheet(libro, instrucciones, 'Instrucciones');
  XLSX.writeFile(libro, 'plantilla_inventarioia.xlsx');
}

/**
 * HU-12 / HU-24 · Archivo de salida: columnas y orden originales + titulo_seo, descripcion, etiquetas.
 * @param {'xlsx'|'csv'} formato
 */
export function descargarResultado({ nombreArchivo, columnas, filas, fichas, formato = 'xlsx' }) {
  const porFila = new Map(fichas.map((f) => [f.numero, f]));
  const encabezado = [...columnas.map((c) => c.original), ...COLUMNAS_SALIDA];
  const cuerpo = filas.map((fila) => {
    const f = porFila.get(fila.numero);
    const generado = f?.estado === 'completada' ? [f.titulo_seo, f.descripcion, f.etiquetas.join(', ')] : ['', '', ''];
    return [...fila.original, ...generado].map(neutralizar);
  });

  const base = nombreArchivo.replace(/\.(xlsx|csv)$/i, '');
  if (formato === 'csv') {
    const blob = new Blob([generarCsv([encabezado, ...cuerpo])], { type: 'text/csv;charset=utf-8' });
    descargarBlob(blob, `${base}_inventarioia.csv`);
    return;
  }
  const hoja = XLSX.utils.aoa_to_sheet([encabezado, ...cuerpo]);
  hoja['!cols'] = encabezado.map((c) => ({ wch: c === 'descripcion' ? 80 : c === 'titulo_seo' ? 50 : 22 }));
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, 'Productos');
  XLSX.writeFile(libro, `${base}_inventarioia.xlsx`);
}

/** Descarga una tabla simple (primera fila = encabezado) como .xlsx o .csv. */
export function descargarTabla(filas, base, formato = 'xlsx', hojaNombre = 'Datos') {
  if (formato === 'csv') {
    descargarBlob(new Blob([generarCsv(filas)], { type: 'text/csv;charset=utf-8' }), `${base}.csv`);
    return;
  }
  const hoja = XLSX.utils.aoa_to_sheet(filas);
  hoja['!cols'] = filas[0].map((_, i) => ({ wch: i < 2 ? 30 : 15 }));
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, hojaNombre.slice(0, 31));
  XLSX.writeFile(libro, `${base}.xlsx`);
}

export { descargarBlob };
