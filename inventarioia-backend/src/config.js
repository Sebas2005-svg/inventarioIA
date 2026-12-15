/**
 * Configuración del backend leída desde variables de entorno (.env).
 */
const env = process.env;

const lista = (v) =>
  String(v || '')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

export const config = {
  puerto: Number(env.PORT) || 8080,
  corsOrigen: lista(env.CORS_ORIGIN || 'http://localhost:5173'),

  credencialesFirebase: env.FIREBASE_CREDENTIALS || './serviceAccountKey.json',

  gemini: {
    apiKey: env.GEMINI_API_KEY || '',
    modelo: env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    filasPorSolicitud: Math.max(1, Number(env.GEMINI_FILAS_POR_SOLICITUD) || 10),
    pausaMs: Math.max(0, Number(env.GEMINI_PAUSA_MS ?? 6000)),
  },

  repositorio: (env.REPOSITORIO || 'firestore').toLowerCase(),
  ia: (env.IA || 'gemini').toLowerCase(),

  adminEmails: lista(env.ADMIN_EMAILS),
  cuotaDiariaIa: Number(env.CUOTA_DIARIA_IA) || 1000,
};

/** Límites de carga (HU-06, RNF-07). */
export const LIMITES = {
  maxFilas: 200,
  maxBytes: 5 * 1024 * 1024,
  extensiones: ['.xlsx', '.csv'],
  retencionDias: 90,
};

/** Columnas de la plantilla (Anexo E del Informe de Formulación y Diseño). */
export const COLUMNAS_OBLIGATORIAS = ['nombre_producto', 'categoria_rubro', 'caracteristicas'];
export const COLUMNAS_OPCIONALES = ['material', 'origen', 'precio', 'publico_objetivo', 'palabras_clave'];
export const COLUMNAS_SALIDA = ['titulo_seo', 'descripcion', 'etiquetas'];

/** Planes (Tabla 4 del Informe de Formulación y Diseño). */
export const PLANES = [
  { id: 'gratuito', nombre: 'Gratuito', limite: 30, precio: 0 },
  { id: 'emprende', nombre: 'Emprende', limite: 300, precio: 6990 },
  { id: 'pro', nombre: 'Pro', limite: 1500, precio: 14990 },
];

export const planDe = (id) => PLANES.find((p) => p.id === id) || PLANES[0];
