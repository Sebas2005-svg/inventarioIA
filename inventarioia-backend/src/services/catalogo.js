/**
 * Lógica de negocio de lotes, fichas, historial y cuenta.
 * Las rutas solo traducen HTTP ↔ estas funciones.
 */
import { LIMITES, COLUMNAS_OBLIGATORIAS, config, planDe } from '../config.js';
import { ApiError, LimiteError, noEncontrado } from '../lib/errores.js';
import { mesDe, diaDe } from '../lib/fechas.js';
import { leerArchivo, generarResultado } from './archivos.js';
import { validarArchivo, validarContenido } from './validacion.js';
import { productoParaIA, normalizarFicha } from './ia.js';

const RETENCION_MS = LIMITES.retencionDias * 864e5;
const LOTE_TRABADO_MS = 60_000;

export function crearCatalogo({ repo, uso, procesador }) {
  /* ---------- Formato de respuesta (docs/API.md) ---------- */
  const resumen = (l) => {
    const total = l.fichasTotal || 0;
    return {
      id: l.id,
      nombreArchivo: l.nombreArchivo,
      creado: l.creado,
      estado: l.estado,
      totalFilas: l.filas?.length ?? l.totalFilas ?? 0,
      validacion: l.validacion,
      filasSinProcesar: l.filasSinProcesar || [],
      progreso: total ? Math.round(((total - (l.pendientes || 0)) / total) * 100) : 0,
      completadas: l.completadas || 0,
      conError: l.conError || 0,
      inicio: l.inicio ?? null,
      fin: l.fin ?? null,
      duracionMs: l.duracionMs ?? null,
      expirado: Date.now() - l.creado > RETENCION_MS,
    };
  };

  const fichaPublica = (f) => ({
    id: f.id,
    numero: f.numero,
    nombre: f.nombre,
    estado: f.estado,
    titulo_seo: f.titulo_seo ?? null,
    descripcion: f.descripcion ?? null,
    etiquetas: f.etiquetas ?? [],
    error: f.error ?? null,
    editada: Boolean(f.editada),
  });

  /** Si el servidor se reinició con un lote en proceso, lo vuelve a encolar. */
  function revisarTrabado(uid, l) {
    if ((l.estado === 'en_cola' || l.estado === 'procesando') && !procesador.activo(l.id)) {
      if (Date.now() - (l.actualizado || 0) > LOTE_TRABADO_MS) procesador.encolar(uid, l.id);
    }
  }

  async function obtenerLoteOError(uid, id) {
    const l = await repo.obtenerLote(uid, id);
    if (!l) throw noEncontrado('esa carga. Puede que haya sido eliminada');
    return l;
  }

  function validarEdicion(cambios) {
    const limpio = {};
    if (cambios.titulo_seo != null) {
      const t = String(cambios.titulo_seo).trim();
      if (!t) throw new ApiError('El título no puede quedar vacío.', 422);
      if (t.length > 70) throw new ApiError('El título no puede superar los 70 caracteres.', 422);
      limpio.titulo_seo = t;
    }
    if (cambios.descripcion != null) {
      const d = String(cambios.descripcion).trim();
      if (!d) throw new ApiError('La descripción no puede quedar vacía.', 422);
      limpio.descripcion = d.slice(0, 5000);
    }
    if (cambios.etiquetas != null) {
      const e = (Array.isArray(cambios.etiquetas) ? cambios.etiquetas : String(cambios.etiquetas).split(','))
        .map((x) => String(x).trim())
        .filter(Boolean)
        .slice(0, 12);
      if (!e.length) throw new ApiError('Agrega al menos una etiqueta.', 422);
      limpio.etiquetas = e;
    }
    return { ...limpio, editada: true };
  }

  return {
    resumen,

    /** POST /lotes · HU-06, HU-07 */
    async crearLote(uid, archivo) {
      if (!archivo) throw new ApiError('No recibimos ningún archivo.', 400);
      validarArchivo({ nombre: archivo.originalname, bytes: archivo.size });
      const contenido = await leerArchivo(archivo.buffer, archivo.originalname);
      const validacion = validarContenido(contenido);

      const lote = await repo.crearLote(uid, {
        nombreArchivo: archivo.originalname,
        creado: Date.now(),
        estado: 'validado',
        columnas: contenido.columnas,
        filas: contenido.filas.map(({ numero, original }) => ({ numero, original })),
        validacion,
        filasSinProcesar: [],
        fichasTotal: 0,
        pendientes: 0,
        completadas: 0,
        conError: 0,
      });
      const validas = new Set(validacion.filasValidas);
      const fichas = await repo.crearFichas(
        uid,
        lote.id,
        contenido.filas
          .filter((f) => validas.has(f.numero))
          .map((f) => ({ numero: f.numero, nombre: f.valores.nombre_producto, estado: 'sin_procesar', intentos: 0 }))
      );
      return { ...resumen(lote), fichas: fichas.map(fichaPublica) };
    },

    /** GET /lotes/:id · HU-08 */
    async detalleLote(uid, id) {
      const l = await obtenerLoteOError(uid, id);
      revisarTrabado(uid, l);
      const fichas = await repo.listarFichas(uid, id);
      return { ...resumen(l), fichas: fichas.map(fichaPublica) };
    },

    /** POST /lotes/:id/procesar · HU-08, HU-22 */
    async procesarLote(uid, id, { cantidad } = {}) {
      const l = await obtenerLoteOError(uid, id);
      if (l.estado !== 'validado') throw new ApiError('Esta carga ya fue procesada.', 409);
      const fichas = (await repo.listarFichas(uid, id)).filter((f) => f.estado === 'sin_procesar');
      const requeridas = fichas.length;
      if (!requeridas) throw new ApiError('No hay filas válidas para procesar.', 422);

      const { disponibles } = await uso.obtener(uid);
      const pedido = cantidad == null ? requeridas : Math.max(0, Math.floor(Number(cantidad)) || 0);
      if (cantidad == null && requeridas > disponibles) {
        throw new LimiteError(disponibles, requeridas);
      }
      const n = Math.min(requeridas, pedido);
      if (n <= 0) throw new ApiError('Indica una cantidad de filas mayor que cero.', 422);

      const reservaMes = await uso.reservar(uid, n); // lanza LimiteError si no alcanza
      const elegidas = fichas.slice(0, n);
      const resto = fichas.slice(n);
      for (const f of elegidas) await repo.actualizarFicha(uid, id, f.id, { estado: 'pendiente' });
      if (resto.length) await repo.eliminarFichas(uid, id, resto.map((f) => f.id));

      await repo.actualizarLote(uid, id, {
        estado: 'en_cola',
        filasSinProcesar: resto.map((f) => f.numero),
        fichasTotal: n,
        pendientes: n,
        completadas: 0,
        conError: 0,
        inicio: Date.now(),
        fin: null,
        reservaMes,
        actualizado: Date.now(),
      });
      procesador.encolar(uid, id);
      return this.detalleLote(uid, id);
    },

    /** POST /lotes/:id/reprocesar · HU-13: solo filas con error, sin duplicar las generadas */
    async reprocesarLote(uid, id) {
      const l = await obtenerLoteOError(uid, id);
      if (l.estado === 'en_cola' || l.estado === 'procesando') throw new ApiError('Esta carga aún se está procesando.', 409);
      const conError = (await repo.listarFichas(uid, id)).filter((f) => f.estado === 'error');
      if (!conError.length) throw new ApiError('Esta carga no tiene filas con error.', 409);

      const reservaMes = await uso.reservar(uid, conError.length);
      for (const f of conError) await repo.actualizarFicha(uid, id, f.id, { estado: 'pendiente', error: null });
      await repo.actualizarLote(uid, id, {
        estado: 'en_cola',
        conError: Math.max(0, (l.conError || 0) - conError.length),
        pendientes: conError.length,
        inicio: Date.now(),
        fin: null,
        reservaMes,
        actualizado: Date.now(),
      });
      procesador.encolar(uid, id);
      return this.detalleLote(uid, id);
    },

    /** GET /lotes/:id/resultado · HU-12, HU-24 */
    async resultadoLote(uid, id, formato = 'xlsx') {
      const l = await obtenerLoteOError(uid, id);
      if (resumen(l).expirado) throw new ApiError('Este archivo fue eliminado por la política de retención de 90 días.', 410);
      if (!['completado', 'con_errores'].includes(l.estado)) throw new ApiError('La carga aún no termina de procesarse.', 409);
      const fichas = await repo.listarFichas(uid, id);
      return generarResultado({ ...l, fichas, formato: formato === 'csv' ? 'csv' : 'xlsx' });
    },

    /** GET /lotes · HU-18 */
    async listarLotes(uid) {
      const lotes = await repo.listarLotes(uid);
      lotes.forEach((l) => revisarTrabado(uid, l));
      return lotes.map(resumen).filter((l) => !l.expirado);
    },

    /** PATCH /lotes/:loteId/fichas/:fichaId · HU-16 */
    async editarFichaDeLote(uid, loteId, fichaId, cambios) {
      const f = await repo.obtenerFicha(uid, loteId, fichaId);
      if (!f) throw noEncontrado('esa ficha');
      if (f.estado !== 'completada') throw new ApiError('Solo puedes editar fichas ya generadas.', 409);
      await repo.actualizarFicha(uid, loteId, fichaId, validarEdicion(cambios));
      return fichaPublica(await repo.obtenerFicha(uid, loteId, fichaId));
    },

    /** POST /fichas · HU-14, HU-15 */
    async generarIndividual(uid, cuerpo = {}) {
      const valores = {};
      Object.entries(cuerpo).forEach(([k, v]) => {
        if (typeof v === 'string' || typeof v === 'number') valores[k] = String(v).trim().slice(0, 1000);
      });
      const faltan = COLUMNAS_OBLIGATORIAS.filter((c) => !valores[c]);
      if (faltan.length) throw new ApiError(`Faltan datos obligatorios: ${faltan.join(', ')}.`, 422, { camposFaltantes: faltan });

      const reservaMes = await uso.reservar(uid, 1); // HU-14: si no quedan filas, no genera
      const { respuestas, error, solicitudes } = await procesador.generarConReintentos([productoParaIA(1, valores)]);
      await uso.registrarSolicitudes(uid, solicitudes);
      const r = error ? { ok: false, error } : normalizarFicha(respuestas?.[0]);
      await uso.confirmar(uid, reservaMes, r.ok ? 1 : 0, r.ok ? 0 : 1);
      if (!r.ok) throw new ApiError(`${r.error} No se descontó del plan; inténtalo de nuevo.`, 502);

      const ahora = Date.now();
      const f = await repo.crearIndividual(uid, {
        nombre: valores.nombre_producto,
        valores,
        ...r.ficha,
        estado: 'completada',
        editada: false,
        creado: ahora,
        terminada: ahora,
      });
      return { ...fichaPublica(f), numero: 0, origen: 'individual', terminada: f.terminada };
    },

    /** PATCH /fichas/:id · edición de una ficha individual */
    async editarIndividual(uid, id, cambios) {
      const f = await repo.obtenerIndividual(uid, id);
      if (!f) throw noEncontrado('esa ficha');
      await repo.actualizarIndividual(uid, id, validarEdicion(cambios));
      const g = await repo.obtenerIndividual(uid, id);
      return { ...fichaPublica(g), numero: 0, origen: 'individual', terminada: g.terminada };
    },

    /** GET /productos?q= · HU-19 */
    async listarProductos(uid, q = '') {
      const desde = Date.now() - RETENCION_MS;
      const texto = String(q).trim().toLowerCase();
      const lotes = (await repo.listarLotes(uid)).filter((l) => l.creado >= desde && l.completadas > 0);
      const deLotes = [];
      for (const l of lotes) {
        (await repo.listarFichas(uid, l.id))
          .filter((f) => f.estado === 'completada')
          .forEach((f) =>
            deLotes.push({ ...fichaPublica(f), terminada: f.terminada, origen: 'lote', loteId: l.id, nombreArchivo: l.nombreArchivo })
          );
      }
      const individuales = (await repo.listarIndividuales(uid)).map((f) => ({
        ...fichaPublica(f),
        numero: 0,
        terminada: f.terminada,
        origen: 'individual',
      }));
      return [...deLotes, ...individuales]
        .filter((f) => f.terminada >= desde && (!texto || String(f.nombre).toLowerCase().includes(texto)))
        .sort((a, b) => b.terminada - a.terminada);
    },

    /** DELETE /cuenta · RNF-06 */
    async eliminarDatos(uid) {
      await repo.eliminarDatosUsuario(uid);
    },

    /** GET /admin/consumo · HU-23 */
    async consumoAdmin() {
      const mes = mesDe();
      const dia = diaDe();
      const cuota = config.cuotaDiariaIa;
      const pct = (n) => Math.round((n / cuota) * 1000) / 10;
      const usuarios = [];
      for (const u of await repo.listarUsuarios()) {
        // Las cuentas de administración no son clientes: no se listan ni suman al consumo.
        if (config.adminEmails.includes(String(u.email || '').toLowerCase())) continue;
        const k = await repo.obtenerUso(u.uid, mes);
        const plan = planDe(u.plan);
        const solicitudesHoy = k.porDia?.[dia] || 0;
        usuarios.push({
          uid: u.uid,
          negocio: u.negocio || '',
          email: u.email || '',
          plan: plan.nombre,
          limite: plan.limite,
          solicitudesMes: k.solicitudes || 0,
          solicitudesHoy,
          filasMes: k.filas || 0,
          porcentajeCuotaDiaria: pct(solicitudesHoy),
        });
      }
      const total = usuarios.reduce(
        (t, x) => ({
          solicitudesMes: t.solicitudesMes + x.solicitudesMes,
          solicitudesHoy: t.solicitudesHoy + x.solicitudesHoy,
          filasMes: t.filasMes + x.filasMes,
        }),
        { solicitudesMes: 0, solicitudesHoy: 0, filasMes: 0 }
      );
      return {
        mes,
        cuotaDiaria: cuota,
        total: { ...total, porcentajeCuotaDiaria: pct(total.solicitudesHoy) },
        usuarios: usuarios.sort((a, b) => b.solicitudesMes - a.solicitudesMes),
      };
    },

    /** Elimina lotes y fichas con más de 90 días (RNF-15). */
    async limpiarRetencion() {
      const limite = Date.now() - RETENCION_MS;
      let borrados = 0;
      for (const u of await repo.listarUsuarios()) {
        for (const l of await repo.listarLotes(u.uid)) {
          if (l.creado < limite) {
            await repo.eliminarLote(u.uid, l.id);
            borrados++;
          }
        }
        for (const f of await repo.listarIndividuales(u.uid)) {
          if (f.creado < limite) {
            await repo.eliminarIndividual(u.uid, f.id);
            borrados++;
          }
        }
      }
      return borrados;
    },
  };
}
