/**
 * Procesamiento de lotes en segundo plano (RF-08, RNF-02, RNF-09).
 *
 * Cola en memoria del proceso: los lotes se procesan de a uno y, dentro de
 * cada lote, los productos se envían a la IA en grupos (generación agrupada)
 * con una pausa entre solicitudes para respetar la cuota por minuto.
 *
 * En producción esta cola se reemplaza por Cloud Tasks (Informe de
 * Formulación, Tabla 20); la interfaz encolar() se mantiene.
 */
import { esperar } from '../lib/fechas.js';
import { valoresDe } from './archivos.js';
import { productoParaIA, normalizarFicha, esErrorDeCuota } from './ia.js';

export function crearProcesador({ repo, ia, uso, filasPorSolicitud = 10, pausaMs = 6000, reintentos = 2, esperaCuotaMs = 20000, log = console }) {
  const cola = [];
  const activos = new Set();
  let trabajando = false;

  /** Llama a la IA con reintentos (más espera si el error es por cuota). */
  async function generarConReintentos(productos) {
    let solicitudes = 0;
    for (let intento = 0; ; intento++) {
      try {
        solicitudes++;
        return { respuestas: await ia.generar(productos), solicitudes };
      } catch (e) {
        const cuota = esErrorDeCuota(e);
        log.warn?.(`[IA] intento ${intento + 1} falló${cuota ? ' por cuota' : ''}: ${e.message}`);
        if (intento >= reintentos) {
          return {
            solicitudes,
            error: cuota
              ? 'Se alcanzó el límite de solicitudes de la IA. Reprocesa esta fila en unos minutos.'
              : 'La IA no respondió correctamente. Puedes reprocesar esta fila.',
          };
        }
        await esperar(cuota ? esperaCuotaMs * (intento + 1) : 2000 * (intento + 1));
      }
    }
  }

  async function procesarLote(uid, loteId) {
    const lote = await repo.obtenerLote(uid, loteId);
    if (!lote) return;
    const pendientes = (await repo.listarFichas(uid, loteId)).filter((f) => f.estado === 'pendiente');
    const filas = new Map(lote.filas.map((f) => [f.numero, f]));
    let { completadas = 0, conError = 0 } = lote;
    let restantes = pendientes.length;
    const inicio = Date.now();

    await repo.actualizarLote(uid, loteId, { estado: 'procesando', actualizado: Date.now() });

    for (let i = 0; i < pendientes.length; i += filasPorSolicitud) {
      const grupo = pendientes.slice(i, i + filasPorSolicitud);
      const productos = grupo.map((f) => productoParaIA(f.numero, valoresDe(lote.columnas, filas.get(f.numero).original)));
      const { respuestas, error, solicitudes } = await generarConReintentos(productos);
      await uso.registrarSolicitudes(uid, solicitudes);

      const porFila = new Map((respuestas || []).map((r) => [Number(r?.fila), r]));
      let ok = 0;
      let fallidas = 0;
      const ahora = Date.now();
      for (const f of grupo) {
        const r = error ? { ok: false, error } : normalizarFicha(porFila.get(f.numero));
        const comunes = { terminada: ahora, intentos: (f.intentos || 0) + 1 };
        if (r.ok) {
          ok++;
          await repo.actualizarFicha(uid, loteId, f.id, { ...r.ficha, ...comunes, estado: 'completada', error: null });
        } else {
          fallidas++;
          await repo.actualizarFicha(uid, loteId, f.id, { ...comunes, estado: 'error', error: r.error });
        }
      }
      await uso.confirmar(uid, lote.reservaMes, ok, fallidas);

      completadas += ok;
      conError += fallidas;
      restantes -= grupo.length;
      await repo.actualizarLote(uid, loteId, { completadas, conError, pendientes: restantes, actualizado: Date.now() });

      if (restantes > 0 && pausaMs) await esperar(pausaMs);
    }

    const fin = Date.now();
    await repo.actualizarLote(uid, loteId, {
      estado: conError > 0 ? 'con_errores' : 'completado',
      fin,
      duracionMs: (lote.duracionMs || 0) + (fin - inicio),
      pendientes: 0,
      actualizado: fin,
    });
  }

  async function bucle() {
    trabajando = true;
    while (cola.length) {
      const t = cola.shift();
      try {
        await procesarLote(t.uid, t.loteId);
      } catch (e) {
        log.error?.(`[Procesamiento] Lote ${t.loteId}: ${e.stack || e.message}`);
      } finally {
        activos.delete(t.loteId);
      }
    }
    trabajando = false;
  }

  return {
    encolar(uid, loteId) {
      if (activos.has(loteId)) return;
      activos.add(loteId);
      cola.push({ uid, loteId });
      if (!trabajando) bucle();
    },
    activo: (loteId) => activos.has(loteId),
    /** Lotes en cola o en proceso (estado del sistema en el panel de administración). */
    pendientes: () => cola.length + (trabajando ? 1 : 0),
    /** Espera a que la cola termine (para pruebas). */
    async esperarCola() {
      while (trabajando || cola.length) await esperar(20);
    },
    generarConReintentos,
  };
}
