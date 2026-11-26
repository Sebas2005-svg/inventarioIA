/**
 * Configuración central de la aplicación.
 *
 * - Si las variables VITE_FIREBASE_* están completas, la autenticación usa
 *   Firebase Authentication. Si no, se usa el modo demostración.
 * - Si VITE_API_URL está definida, los servicios llaman al backend real
 *   (Node.js + Express). Si no, se usa la API simulada del navegador.
 */
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const useFirebase = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

export const apiUrl = (env.VITE_API_URL || '').trim().replace(/\/$/, '');

if (apiUrl && !/^https?:\/\//.test(apiUrl)) {
  console.error(`VITE_API_URL debe empezar con http:// o https:// (valor actual: "${apiUrl}").`);
}
export const useMockApi = !apiUrl;

export const demoMode = !useFirebase || useMockApi;

/** Límites de carga definidos en el informe (HU-06, RNF-07). */
export const LIMITES_ARCHIVO = {
  maxFilas: 200,
  maxBytes: 5 * 1024 * 1024,
  extensiones: ['.xlsx', '.csv'],
};

/** Columnas de la plantilla (Tabla 39 del Informe de Formulación y Diseño). */
export const COLUMNAS_OBLIGATORIAS = ['nombre_producto', 'categoria_rubro', 'caracteristicas'];
export const COLUMNAS_OPCIONALES = ['material', 'origen', 'precio', 'publico_objetivo', 'palabras_clave'];
export const COLUMNAS_SALIDA = ['titulo_seo', 'descripcion', 'etiquetas'];

/** Frecuencia de actualización del estado de un lote (RF-08: al menos cada 10 s). */
export const INTERVALO_SONDEO_MS = 2000;

/**
 * Cuota diaria de solicitudes a la API de IA usada en el panel de administración (HU-23).
 * Debe coincidir con el límite vigente del modelo de Gemini configurado en el backend.
 */
export const CUOTA_DIARIA_IA = Number(env.VITE_CUOTA_DIARIA_IA) || 1000;

/**
 * Correos con acceso al panel de administración (separados por coma).
 * En producción el permiso real lo valida el backend (custom claim de Firebase);
 * esta lista solo decide si se muestra el enlace en el menú.
 */
export const ADMIN_EMAILS = (env.VITE_ADMIN_EMAILS || 'admin@inventarioia.cl')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const esAdmin = (email) => Boolean(email) && ADMIN_EMAILS.includes(email.toLowerCase());
