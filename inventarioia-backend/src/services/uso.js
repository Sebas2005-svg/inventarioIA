/**
 * Contador de filas del mes y límites del plan (RF-20, RF-21, RF-22).
 *
 * Al iniciar un lote se RESERVAN sus filas para que dos cargas simultáneas no
 * superen el límite. Al terminar cada grupo, las filas generadas pasan a
 * «filas» y las fallidas se liberan: un lote que falla no descuenta (HU-20).
 */
import { planDe, PLANES } from '../config.js';
import { LimiteError, ApiError } from '../lib/errores.js';
import { mesDe, diaDe } from '../lib/fechas.js';

export function crearServicioUso(repo) {
  async function obtener(uid) {
    const usuario = await repo.obtenerUsuario(uid);
    const plan = planDe(usuario?.plan);
    const mes = mesDe();
    const k = await repo.obtenerUso(uid, mes);
    const usadas = Math.max(0, (k.filas || 0) + (k.reservadas || 0));
    return {
      plan: plan.id,
      nombrePlan: plan.nombre,
      limite: plan.limite,
      usadas,
      disponibles: Math.max(0, plan.limite - usadas),
      mes,
    };
  }

  /** Reserva n filas o lanza LimiteError (HU-22). Devuelve el mes de la reserva. */
  async function reservar(uid, n) {
    const uso = await obtener(uid);
    if (n > uso.disponibles) throw new LimiteError(uso.disponibles, n);
    await repo.sumarUso(uid, uso.mes, { reservadas: n });
    return uso.mes;
  }

  /** Confirma un grupo procesado: suma las exitosas y libera la reserva de todas. */
  async function confirmar(uid, mes, exitosas, fallidas) {
    await repo.sumarUso(uid, mes, { filas: exitosas, reservadas: -(exitosas + fallidas) });
  }

  /** Registra solicitudes a la IA para el panel de administración (HU-23). */
  async function registrarSolicitudes(uid, n) {
    if (n > 0) await repo.sumarUso(uid, mesDe(), { solicitudes: n, dia: diaDe() });
  }

  /** HU-21 · Cambio de plan (cobro simulado en el prototipo). */
  async function cambiarPlan(uid, planId) {
    if (!PLANES.some((p) => p.id === planId)) throw new ApiError('Plan no válido.', 400);
    await repo.guardarUsuario(uid, { plan: planId });
    return obtener(uid);
  }

  return { obtener, reservar, confirmar, registrarSolicitudes, cambiarPlan };
}
