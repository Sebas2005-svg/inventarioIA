/**
 * Lectura y escritura de planillas (RF-05, RF-06, RF-12, RF-24, RNF-08).
 * - .xlsx con ExcelJS · .csv con el lector propio (src/lib/csv.js).
 * El archivo de salida conserva las columnas y el orden originales y agrega
 * titulo_seo, descripcion y etiquetas.
 */
import { parsearCsv, generarCsv, decodificarTexto } from '../lib/csv.js';
import { COLUMNAS_OBLIGATORIAS, COLUMNAS_OPCIONALES, COLUMNAS_SALIDA } from '../config.js';
import { ApiError } from '../lib/errores.js';

const cargarExcelJS = async () => (await import('exceljs')).default;

/** «Nombre Producto» → «nombre_producto» */
export function normalizarColumna(nombre) {
  return String(nombre ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

/** Valor de una celda de ExcelJS como texto (fórmulas, texto enriquecido, hipervínculos, fechas). */
function textoCelda(v) {
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text).join('');
    if ('result' in v) return textoCelda(v.result);
    if ('text' in v) return textoCelda(v.text);
    if ('error' in v) return '';
  }
  return String(v);
}

const esVacia = (fila) => fila.every((v) => String(v ?? '').trim() === '');

/** Convierte una matriz (filas × columnas) en columnas y filas con su número de Excel. */
export function desdeMatriz(matriz) {
  const idxEncabezado = matriz.findIndex((f) => !esVacia(f));
  if (idxEncabezado === -1) return { columnas: [], filas: [] };

  const encabezado = matriz[idxEncabezado];
  let ancho = encabezado.length;
  while (ancho > 0 && String(encabezado[ancho - 1] ?? '').trim() === '') ancho--;

  const columnas = encabezado.slice(0, ancho).map((c) => ({ original: String(c ?? '').trim(), clave: normalizarColumna(c) }));
  const filas = [];
  matriz.slice(idxEncabezado + 1).forEach((f, i) => {
    const original = Array.from({ length: ancho }, (_, j) => String(f[j] ?? '').trim());
    if (esVacia(original)) return;
    filas.push({ numero: idxEncabezado + i + 2, original });
  });
  return { columnas, filas: filas.map((f) => ({ ...f, valores: valoresDe(columnas, f.original) })) };
}

export const valoresDe = (columnas, original) =>
  Object.fromEntries(columnas.map((c, j) => [c.clave, original[j] ?? '']));

/** Lee un .xlsx o .csv desde un Buffer. */
export async function leerArchivo(buffer, nombre) {
  try {
    if (nombre.toLowerCase().endsWith('.csv')) {
      return desdeMatriz(parsearCsv(decodificarTexto(buffer)));
    }
    const ExcelJS = await cargarExcelJS();
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load(buffer);
    const hoja = libro.worksheets[0];
    if (!hoja) return { columnas: [], filas: [] };
    const matriz = [];
    for (let r = 1; r <= hoja.rowCount; r++) {
      const fila = hoja.getRow(r);
      const valores = [];
      for (let c = 1; c <= hoja.columnCount; c++) valores.push(textoCelda(fila.getCell(c).value).trim());
      matriz.push(valores);
    }
    return desdeMatriz(matriz);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('No pudimos leer el archivo. Verifica que no esté dañado ni protegido con contraseña.', 400);
  }
}

/** Evita la inyección de fórmulas al abrir el archivo en Excel (OWASP CSV Injection). */
export const neutralizar = (v) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : v);

/** RF-05 · Plantilla con columnas obligatorias, opcionales y una fila de ejemplo. */
export async function generarPlantilla() {
  const ExcelJS = await cargarExcelJS();
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet('Productos');
  const columnas = [...COLUMNAS_OBLIGATORIAS, ...COLUMNAS_OPCIONALES];
  hoja.columns = columnas.map((c) => ({ header: c, key: c, width: Math.max(18, c.length + 4) }));
  hoja.getRow(1).font = { bold: true };
  hoja.addRow([
    'Audífonos inalámbricos over-ear',
    'Tecnología / Audio',
    'Bluetooth 5.3, 30 h de batería, cancelación de ruido',
    'Plástico ABS y cuero sintético',
    'Importado desde China',
    '39990',
    'Estudiantes y trabajo remoto',
    'audífonos bluetooth, cancelación de ruido',
  ]);
  const inst = libro.addWorksheet('Instrucciones');
  inst.columns = [{ width: 20 }, { width: 12 }, { width: 60 }];
  [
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
  ].forEach((f) => inst.addRow(f));
  inst.getRow(1).font = { bold: true };
  return Buffer.from(await libro.xlsx.writeBuffer());
}

/** RF-12 / RF-24 · Archivo de resultado. */
export async function generarResultado({ nombreArchivo, columnas, filas, fichas, formato = 'xlsx' }) {
  const porFila = new Map(fichas.map((f) => [f.numero, f]));
  const encabezado = [...columnas.map((c) => c.original), ...COLUMNAS_SALIDA];
  const cuerpo = filas.map((fila) => {
    const f = porFila.get(fila.numero);
    const generado =
      f?.estado === 'completada' ? [f.titulo_seo, f.descripcion, (f.etiquetas || []).join(', ')] : ['', '', ''];
    return [...fila.original, ...generado].map(neutralizar);
  });
  const base = nombreArchivo.replace(/\.(xlsx|csv)$/i, '') + '_inventarioia';

  if (formato === 'csv') {
    return {
      buffer: Buffer.from(generarCsv([encabezado, ...cuerpo]), 'utf8'),
      nombre: `${base}.csv`,
      tipo: 'text/csv; charset=utf-8',
    };
  }
  const ExcelJS = await cargarExcelJS();
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet('Productos');
  hoja.addRow(encabezado).font = { bold: true };
  cuerpo.forEach((f) => hoja.addRow(f));
  encabezado.forEach((c, i) => {
    hoja.getColumn(i + 1).width = c === 'descripcion' ? 80 : c === 'titulo_seo' ? 50 : 22;
  });
  return {
    buffer: Buffer.from(await libro.xlsx.writeBuffer()),
    nombre: `${base}.xlsx`,
    tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  };
}
