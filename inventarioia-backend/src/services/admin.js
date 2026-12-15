/**
 * Panel de administración (HU-23 y extensiones):
 *   - Gestión de usuarios: lista, suspender/reactivar, cambiar plan, reiniciar el contador del mes.
 *   - Métricas del negocio: ingresos estimados, fichas por día, tasa de error, tiempo promedio.
 *   - Soporte y monitoreo: lotes con error de todos los clientes, reprocesar, estado del sistema.
 *   - Exportación del consumo y registro de auditoría de cada acción del administrador.
 *
 * Las cuentas de administración (ADMIN_EMAILS) no son clientes: no se listan ni se pueden modificar.
 */
import { config, PLANES, planDe, LIMITES } from '../config.js';
import { ApiError, noEncontrado } from '../lib/errores.js';
import { mesDe, diaDe } from '../lib/fechas.js';
import { generarCsv } from '../lib/csv.js';
import { neutralizar } from './archivos.js';

const RETENCION_MS = LIMITES.retencionDias * 864e5;
const inicio = Date.now();

/** Días del mes ("2026-12-01" …) hasta hoy si es el mes en curso. */
function diasDelMes(mes, ahora = Date.now()) {
  const [a, m] = mes.split('-').map(Number);
  const total = new Date(a, m, 0).getDate();
  const hasta = mesDe(ahora) === mes ? Number(diaDe(ahora).slice(8)) : total;
  return Array.from({ length: hasta }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`);
}

export function crearAdmin({ repo, catalogo, procesador, cuentas, iaNombre = '' }) {
  const esCuentaAdmin = (u) => config.adminEmails.includes(String(u?.email || '').toLowerCase());

  async function clientes() {
    return (await repo.listarUsuarios()).filter((u) => !esCuentaAdmin(u));
  }

  async function obtenerCliente(uid) {
    const u = await repo.obtenerUsuario(uid);
    if (!u) throw noEncontrado('ese usuario');
    if (esCuentaAdmin(u)) throw new ApiError('Las cuentas de administración no se pueden modificar desde el panel.', 400);
    return u;
  }

  async function auditar(admin, accion, objetivo, detalle = '') {
    await repo.registrarAuditoria({
      fecha: Date.now(),
      admin: admin?.email || 'desconocido',
      accion,
      objetivo: objetivo || '',
      detalle,
    });
  }

  /* ------------------------------------------------------------------ */
  /* Gestión de usuarios                                                 */
  /* ------------------------------------------------------------------ */

  /** GET /admin/usuarios */
  async function listarUsuarios() {
    const mes = mesDe();
    const auth = await cuentas.listar().catch(() => new Map());
    const lista = [];
    for (const u of await clientes()) {
      const plan = planDe(u.plan);
      const k = await repo.obtenerUso(u.uid, mes);
      const a = auth.get(u.uid) || {};
      const usadas = Math.max(0, (k.filas || 0) + (k.reservadas || 0));
      lista.push({
        uid: u.uid,
        email: u.email || '',
        negocio: u.negocio || '',
        plan: plan.id,
        nombrePlan: plan.nombre,
        limite: plan.limite,
        usadas,
        porcentajeUso: plan.limite ? Math.round((usadas / plan.limite) * 1000) / 10 : 0,
        solicitudesMes: k.solicitudes || 0,
        cargas: (await repo.listarLotes(u.uid)).length,
        creado: a.creado || u.creado || null,
        ultimoAcceso: a.ultimoAcceso || null,
        suspendido: Boolean(a.suspendido ?? u.suspendido),
      });
    }
    return lista.sort((x, y) => (y.creado || 0) - (x.creado || 0));
  }

  /** PATCH /admin/usuarios/:uid · { plan?, suspendido? } */
  async function actualizarUsuario(admin, uid, { plan, suspendido } = {}) {
    const u = await obtenerCliente(uid);
    if (plan !== undefined) {
      if (!PLANES.some((p) => p.id === plan)) throw new ApiError('Plan no válido.', 400);
      if (plan !== planDe(u.plan).id) {
        await repo.guardarUsuario(uid, { plan });
        await auditar(admin, 'Cambiar plan', u.email, `${planDe(u.plan).nombre} → ${planDe(plan).nombre}`);
      }
    }
    if (suspendido !== undefined) {
      const valor = Boolean(suspendido);
      await cuentas.suspender(uid, valor);
      await repo.guardarUsuario(uid, { suspendido: valor });
      await auditar(admin, valor ? 'Suspender cuenta' : 'Reactivar cuenta', u.email);
    }
    return (await listarUsuarios()).find((x) => x.uid === uid);
  }

  /** POST /admin/usuarios/:uid/reiniciar-uso */
  async function reiniciarUso(admin, uid) {
    const u = await obtenerCliente(uid);
    const mes = mesDe();
    const antes = (await repo.obtenerUso(uid, mes)).filas || 0;
    await repo.reiniciarFilas(uid, mes);
    await auditar(admin, 'Reiniciar contador del mes', u.email, `${antes} filas → 0 (${mes})`);
    return (await listarUsuarios()).find((x) => x.uid === uid);
  }

  /* ------------------------------------------------------------------ */
  /* Métricas del negocio                                                */
  /* ------------------------------------------------------------------ */

  /** GET /admin/metricas */
  async function metricas() {
    const mes = mesDe();
    const dias = diasDelMes(mes);
    const porDia = Object.fromEntries(dias.map((d) => [d, { dia: d, fichas: 0, errores: 0, solicitudes: 0 }]));
    const desde = Date.now() - 45 * 864e5;
    const auth = await cuentas.listar().catch(() => new Map());

    const porPlan = Object.fromEntries(PLANES.map((p) => [p.id, { id: p.id, nombre: p.nombre, precio: p.precio, clientes: 0 }]));
    let suspendidos = 0;
    let filasMes = 0;
    let solicitudesMes = 0;
    let completadas = 0;
    let errores = 0;
    let duracionTotal = 0;
    let productosMedidos = 0;
    const cercaDelLimite = [];

    for (const u of await clientes()) {
      const plan = planDe(u.plan);
      const suspendido = Boolean(auth.get(u.uid)?.suspendido ?? u.suspendido);
      if (suspendido) suspendidos++;
      else porPlan[plan.id].clientes++;

      const k = await repo.obtenerUso(u.uid, mes);
      filasMes += k.filas || 0;
      solicitudesMes += k.solicitudes || 0;
      Object.entries(k.porDia || {}).forEach(([d, n]) => {
        if (porDia[d]) porDia[d].solicitudes += n;
      });
      const usadas = (k.filas || 0) + (k.reservadas || 0);
      if (plan.limite && usadas / plan.limite >= 0.8) {
        cercaDelLimite.push({ uid: u.uid, email: u.email || '', negocio: u.negocio || '', plan: plan.nombre, usadas, limite: plan.limite });
      }

      for (const l of await repo.listarLotes(u.uid)) {
        if (l.creado < desde) continue;
        if (l.fin && mesDe(l.fin) === mes && l.duracionMs) {
          duracionTotal += l.duracionMs;
          productosMedidos += l.fichasTotal || (l.completadas || 0) + (l.conError || 0);
        }
        for (const f of await repo.listarFichas(u.uid, l.id)) {
          if (!f.terminada || mesDe(f.terminada) !== mes) continue;
          const d = porDia[diaDe(f.terminada)];
          if (f.estado === 'completada') {
            completadas++;
            if (d) d.fichas++;
          } else if (f.estado === 'error') {
            errores++;
            if (d) d.errores++;
          }
        }
      }
      for (const f of await repo.listarIndividuales(u.uid)) {
        if (!f.terminada || mesDe(f.terminada) !== mes) continue;
        completadas++;
        const d = porDia[diaDe(f.terminada)];
        if (d) d.fichas++;
      }
    }

    const planes = Object.values(porPlan);
    return {
      mes,
      clientes: planes.reduce((t, p) => t + p.clientes, 0) + suspendidos,
      suspendidos,
      planes,
      ingresosMensuales: planes.reduce((t, p) => t + p.clientes * p.precio, 0),
      filasMes,
      solicitudesMes,
      fichasMes: completadas,
      erroresMes: errores,
      tasaError: completadas + errores ? Math.round((errores / (completadas + errores)) * 1000) / 10 : 0,
      tiempoPromedioMs: productosMedidos ? Math.round(duracionTotal / productosMedidos) : null,
      porDia: Object.values(porDia),
      cercaDelLimite: cercaDelLimite.sort((a, b) => b.usadas / b.limite - a.usadas / a.limite),
    };
  }

  /* ------------------------------------------------------------------ */
  /* Soporte y monitoreo                                                 */
  /* ------------------------------------------------------------------ */

  /** GET /admin/lotes-con-error */
  async function lotesConError() {
    const desde = Date.now() - RETENCION_MS;
    const lista = [];
    for (const u of await clientes()) {
      for (const l of await repo.listarLotes(u.uid)) {
        if (l.creado < desde || !(l.conError > 0) || l.estado === 'en_cola' || l.estado === 'procesando') continue;
        const fallidas = (await repo.listarFichas(u.uid, l.id)).filter((f) => f.estado === 'error');
        if (!fallidas.length) continue;
        lista.push({
          uid: u.uid,
          email: u.email || '',
          negocio: u.negocio || '',
          loteId: l.id,
          nombreArchivo: l.nombreArchivo,
          creado: l.creado,
          completadas: l.completadas || 0,
          conError: fallidas.length,
          motivos: [...new Set(fallidas.map((f) => f.error).filter(Boolean))].slice(0, 3),
        });
      }
    }
    return lista.sort((a, b) => b.creado - a.creado);
  }

  /** POST /admin/lotes/:uid/:loteId/reprocesar */
  async function reprocesar(admin, uid, loteId) {
    const u = await obtenerCliente(uid);
    const l = await catalogo.reprocesarLote(uid, loteId);
    await auditar(admin, 'Reprocesar lote', u.email, `${l.nombreArchivo} (${l.id})`);
    return l;
  }

  /** GET /admin/estado */
  async function estado() {
    const t0 = Date.now();
    let repositorio;
    let usuarios = [];
    try {
      usuarios = await repo.listarUsuarios();
      repositorio = { nombre: repo.nombre, ok: true, latenciaMs: Date.now() - t0 };
    } catch (e) {
      repositorio = { nombre: repo.nombre, ok: false, latenciaMs: Date.now() - t0, error: e.message };
    }
    const mes = mesDe();
    const dia = diaDe();
    let solicitudesHoy = 0;
    for (const u of usuarios) solicitudesHoy += (await repo.obtenerUso(u.uid, mes)).porDia?.[dia] || 0;
    return {
      repositorio,
      ia: { nombre: iaNombre },
      cola: { pendientes: procesador.pendientes() },
      cuota: {
        solicitudesHoy,
        cuotaDiaria: config.cuotaDiariaIa,
        porcentaje: Math.round((solicitudesHoy / config.cuotaDiariaIa) * 1000) / 10,
      },
      servidor: { inicio, activoSeg: Math.round((Date.now() - inicio) / 1000), node: process.version },
    };
  }

  /* ------------------------------------------------------------------ */
  /* Exportar y auditoría                                                */
  /* ------------------------------------------------------------------ */

  /** GET /admin/exportar?formato=xlsx|csv */
  async function exportar(admin, formato = 'xlsx') {
    const mes = mesDe();
    const usuarios = await listarUsuarios();
    const fecha = (t) => (t ? new Date(t).toISOString().slice(0, 10) : '');
    const encabezado = ['Negocio', 'Correo', 'Plan', 'Límite', 'Filas usadas', '% del plan', 'Solicitudes IA', 'Cargas', 'Registro', 'Último acceso', 'Estado'];
    const filas = usuarios.map((u) =>
      [u.negocio, u.email, u.nombrePlan, u.limite, u.usadas, u.porcentajeUso, u.solicitudesMes, u.cargas, fecha(u.creado), fecha(u.ultimoAcceso), u.suspendido ? 'Suspendida' : 'Activa'].map(neutralizar)
    );
    await auditar(admin, 'Exportar consumo', '', `${mes} · ${formato}`);
    const base = `consumo_inventarioia_${mes}`;

    if (formato === 'csv') {
      return { buffer: Buffer.from(generarCsv([encabezado, ...filas]), 'utf8'), nombre: `${base}.csv`, tipo: 'text/csv; charset=utf-8' };
    }
    const ExcelJS = (await import('exceljs')).default;
    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet(`Consumo ${mes}`);
    hoja.addRow(encabezado).font = { bold: true };
    filas.forEach((f) => hoja.addRow(f));
    encabezado.forEach((c, i) => {
      hoja.getColumn(i + 1).width = i < 2 ? 30 : 15;
    });
    const m = await metricas();
    const resumen = libro.addWorksheet('Resumen');
    resumen.columns = [{ width: 32 }, { width: 18 }];
    [
      ['Mes', m.mes],
      ['Clientes', m.clientes],
      ['Cuentas suspendidas', m.suspendidos],
      ...m.planes.map((p) => [`Clientes plan ${p.nombre}`, p.clientes]),
      ['Ingresos mensuales estimados (CLP)', m.ingresosMensuales],
      ['Fichas generadas', m.fichasMes],
      ['Fichas con error', m.erroresMes],
      ['Tasa de error (%)', m.tasaError],
      ['Tiempo promedio por producto (s)', m.tiempoPromedioMs == null ? '' : Math.round(m.tiempoPromedioMs / 100) / 10],
      ['Solicitudes a la IA', m.solicitudesMes],
    ].forEach((f) => resumen.addRow(f));
    resumen.getColumn(1).font = { bold: true };
    return {
      buffer: Buffer.from(await libro.xlsx.writeBuffer()),
      nombre: `${base}.xlsx`,
      tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  /** GET /admin/auditoria */
  const listarAuditoria = () => repo.listarAuditoria(100);

  return { listarUsuarios, actualizarUsuario, reiniciarUso, metricas, lotesConError, reprocesar, estado, exportar, listarAuditoria };
}
