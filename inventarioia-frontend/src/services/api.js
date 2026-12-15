/**
 * Cliente de la API de InventarioIA.
 *
 * Si VITE_API_URL está definida, llama al backend real (Node.js + Express)
 * enviando el token de Firebase en el encabezado Authorization.
 * Si no, usa la API simulada del navegador (modo demostración).
 *
 * El contrato de cada servicio está documentado en docs/API.md y
 * corresponde a la Tabla 33 del Informe de Desarrollo.
 */
import { apiUrl, useMockApi } from '../config';
import { auth } from './auth';
import { crearMockApi } from './demo/mockApi';
import { descargarBlob } from '../lib/excel';
import { ApiError, LimiteError } from './errores';

export { ApiError, LimiteError };

async function solicitud(ruta, { method = 'GET', body, blob = false } = {}) {
  const token = await auth.obtenerToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const esFormData = body instanceof FormData;
  if (body && !esFormData) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${apiUrl}${ruta}`, {
      method,
      headers,
      body: body ? (esFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError('No pudimos conectar con el servidor. Revisa que el backend esté encendido (npm run dev) e inténtalo de nuevo.', 0);
  }

  if (!res.ok) {
    let info = {};
    try {
      info = await res.json();
    } catch {
      /* respuesta sin cuerpo JSON */
    }
    if (res.status === 402) throw new LimiteError(info.disponibles ?? 0, info.requeridas ?? 0);
    throw new ApiError(info.mensaje || `Error ${res.status} del servidor.`, res.status);
  }

  // Si VITE_API_URL está mal escrita, la petición llega al propio Vite, que responde con la página HTML.
  if ((res.headers.get('Content-Type') || '').includes('text/html')) {
    throw new ApiError(
      `El frontend no está llegando al backend (se pidió ${apiUrl}${ruta}). Revisa que VITE_API_URL en .env sea http://localhost:8080/api y reinicia npm run dev.`,
      0
    );
  }

  if (blob) {
    const cd = res.headers.get('Content-Disposition') || '';
    const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(cd)?.[1];
    const nombre = utf8 ? decodeURIComponent(utf8) : /filename="?([^";]+)"?/.exec(cd)?.[1];
    return { blob: await res.blob(), nombre };
  }
  return res.status === 204 ? null : res.json();
}

const apiReal = {
  async descargarPlantilla() {
    const { blob, nombre } = await solicitud('/plantilla', { blob: true });
    descargarBlob(blob, nombre || 'plantilla_inventarioia.xlsx');
  },
  crearLote(archivo) {
    const form = new FormData();
    form.append('archivo', archivo);
    return solicitud('/lotes', { method: 'POST', body: form });
  },
  procesarLote: (id, opciones = {}) => solicitud(`/lotes/${id}/procesar`, { method: 'POST', body: opciones }),
  obtenerLote: (id) => solicitud(`/lotes/${id}`),
  reprocesarLote: (id) => solicitud(`/lotes/${id}/reprocesar`, { method: 'POST' }),
  async descargarResultado(id, formato = 'xlsx') {
    const { blob, nombre } = await solicitud(`/lotes/${id}/resultado?formato=${formato}`, { blob: true });
    descargarBlob(blob, nombre || `resultado.${formato}`);
  },
  listarLotes: () => solicitud('/lotes'),
  editarFicha: (loteId, fichaId, cambios) =>
    solicitud(`/lotes/${loteId}/fichas/${fichaId}`, { method: 'PATCH', body: cambios }),
  obtenerUso: () => solicitud('/uso'),
  generarFichaIndividual: (valores) => solicitud('/fichas', { method: 'POST', body: valores }),
  listarProductos: (q = '') => solicitud(`/productos?q=${encodeURIComponent(q)}`),
  editarFichaIndividual: (fichaId, cambios) => solicitud(`/fichas/${fichaId}`, { method: 'PATCH', body: cambios }),
  eliminarDatos: () => solicitud('/cuenta', { method: 'DELETE' }),
  consumoAdmin: () => solicitud('/admin/consumo'),

  // Panel de administración
  adminUsuarios: () => solicitud('/admin/usuarios'),
  adminActualizarUsuario: (uid, cambios) => solicitud(`/admin/usuarios/${uid}`, { method: 'PATCH', body: cambios }),
  adminReiniciarUso: (uid) => solicitud(`/admin/usuarios/${uid}/reiniciar-uso`, { method: 'POST' }),
  adminMetricas: () => solicitud('/admin/metricas'),
  adminLotesConError: () => solicitud('/admin/lotes-con-error'),
  adminReprocesar: (uid, loteId) => solicitud(`/admin/lotes/${uid}/${loteId}/reprocesar`, { method: 'POST' }),
  adminEstado: () => solicitud('/admin/estado'),
  async adminExportar(formato = 'xlsx') {
    const { blob, nombre } = await solicitud(`/admin/exportar?formato=${formato}`, { blob: true });
    descargarBlob(blob, nombre || `consumo_inventarioia.${formato}`);
  },
  adminAuditoria: () => solicitud('/admin/auditoria'),
  cambiarPlan: (planId) => solicitud('/planes/cambiar', { method: 'POST', body: { plan: planId } }),
};

// En modo demo, el uid de la sesión identifica los datos guardados en el navegador.
export const api = useMockApi ? crearMockApi(() => auth.uidActual(), () => auth.emailActual()) : apiReal;
