/**
 * API SIMULADA (modo demostración).
 *
 * Implementa en el navegador el mismo contrato que tendrá el backend
 * (Tabla 33 del Informe de Desarrollo), para que el frontend pueda
 * demostrarse completo antes de que exista la API real.
 *
 * El procesamiento en segundo plano se simula por tiempo: a cada fila se le
 * asigna un instante de término y, cada vez que se consulta el lote, se
 * «materializan» las filas cuyo tiempo ya pasó. Así el avance continúa
 * aunque el usuario navegue por otras pantallas (HU-08).
 */
import { leer, guardar, borrar, nuevoId, esperar } from './storage';
import { generarFicha } from '../../lib/generadorDemo';
import { leerArchivo, descargarPlantilla as plantillaLocal, descargarResultado as resultadoLocal, descargarTabla } from '../../lib/excel';
import { validarArchivo, validarContenido } from '../../lib/validacion';
import { plans } from '../../data/landing';
import { ApiError, LimiteError } from '../errores';
import { CUOTA_DIARIA_IA, esAdmin } from '../../config';

const MS_POR_FILA = 450; // tiempo simulado de generación por producto
const MS_EN_COLA = 1200;
const RETENCION_DIAS = 90;

const mesDe = (fecha) => new Date(fecha).toISOString().slice(0, 7);
const mesActual = () => mesDe(Date.now());

function datos(uid) {
  const d = leer(`datos.${uid}`, { plan: 'gratuito', lotes: [] });
  d.individuales ??= [];
  return d;
}
function guardarDatos(uid, d) {
  guardar(`datos.${uid}`, d);
}

/** Filas ocupadas este mes: completadas + reservadas en proceso. Las fallidas no cuentan (HU-20). */
function calcularUso(d) {
  const mes = mesActual();
  // El administrador puede reiniciar el contador del mes: solo cuentan las fichas posteriores.
  const desde = d.reinicio?.mes === mes ? d.reinicio.t : 0;
  let usadas = 0;
  d.lotes.forEach((l) =>
    l.fichas.forEach((f) => {
      if (f.estado === 'completada' && mesDe(f.terminada) === mes && f.terminada > desde) usadas++;
      if (f.estado === 'pendiente') usadas++;
    })
  );
  d.individuales.forEach((f) => {
    if (mesDe(f.terminada) === mes && f.terminada > desde) usadas++;
  });
  const plan = plans.find((p) => p.id === d.plan) || plans[0];
  return { plan: plan.id, nombrePlan: plan.name, limite: plan.limite, usadas, disponibles: Math.max(0, plan.limite - usadas), mes };
}

/** Simula que la IA falla en algunas filas en el primer intento (para demostrar HU-13). */
const fallaSimulada = (pos, intento) => intento === 0 && pos % 12 === 6;

/** Aplica el paso del tiempo a un lote en proceso. */
function avanzar(lote) {
  if (!['en_cola', 'procesando'].includes(lote.estado)) return false;
  const ahora = Date.now();
  let cambio = false;

  lote.fichas.forEach((f, pos) => {
    if (f.estado !== 'pendiente' || f.terminaEn > ahora) return;
    const fila = lote.filas.find((x) => x.numero === f.numero);
    if (fallaSimulada(pos, f.intentos)) {
      Object.assign(f, { estado: 'error', error: 'La API de IA no respondió a tiempo (límite de solicitudes por minuto).' });
    } else {
      Object.assign(f, generarFicha(fila.valores), { estado: 'completada', error: null });
    }
    f.terminada = f.terminaEn;
    f.intentos += 1;
    cambio = true;
  });

  const pendientes = lote.fichas.filter((f) => f.estado === 'pendiente');
  const nuevoEstado = !pendientes.length
    ? lote.fichas.some((f) => f.estado === 'error')
      ? 'con_errores'
      : 'completado'
    : ahora - lote.inicio < MS_EN_COLA
      ? 'en_cola'
      : 'procesando';

  if (nuevoEstado !== lote.estado) {
    lote.estado = nuevoEstado;
    cambio = true;
  }
  if (!pendientes.length && !lote.fin) {
    lote.fin = Math.max(...lote.fichas.map((f) => f.terminada || 0));
    lote.duracionMs = (lote.duracionMs || 0) + (lote.fin - lote.inicio); // suma procesamiento + reprocesos
    cambio = true;
  }
  return cambio;
}

function resumen(lote) {
  const total = lote.fichas.length;
  const hechas = lote.fichas.filter((f) => f.estado !== 'pendiente').length;
  return {
    id: lote.id,
    nombreArchivo: lote.nombreArchivo,
    creado: lote.creado,
    estado: lote.estado,
    totalFilas: lote.filas.length,
    validacion: lote.validacion,
    filasSinProcesar: lote.filasSinProcesar,
    progreso: total ? Math.round((hechas / total) * 100) : 0,
    completadas: lote.fichas.filter((f) => f.estado === 'completada').length,
    conError: lote.fichas.filter((f) => f.estado === 'error').length,
    inicio: lote.inicio,
    fin: lote.fin,
    duracionMs: lote.duracionMs ?? null,
    expirado: Date.now() - lote.creado > RETENCION_DIAS * 864e5,
  };
}

const detalle = (lote) => ({
  ...resumen(lote),
  fichas: lote.fichas.map(({ id, numero, nombre, estado, titulo_seo, descripcion, etiquetas, error, editada }) => ({
    id, numero, nombre, estado, titulo_seo, descripcion, etiquetas, error, editada,
  })),
});

function obtener(uid, id) {
  const d = datos(uid);
  const lote = d.lotes.find((l) => l.id === id);
  if (!lote) throw new ApiError('No encontramos esa carga. Puede que haya sido eliminada.', 404);
  return { d, lote };
}

function iniciarFilas(lote, numeros) {
  const ahora = Date.now();
  let k = 0;
  lote.fichas.forEach((f) => {
    if (numeros.includes(f.numero)) {
      k++;
      Object.assign(f, { estado: 'pendiente', error: null, terminaEn: ahora + MS_EN_COLA + k * MS_POR_FILA });
    }
  });
  lote.estado = 'en_cola';
  lote.inicio = ahora;
  lote.fin = null;
}

const hoy = () => new Date().toISOString().slice(0, 10);
const diaDe = (t) => new Date(t).toISOString().slice(0, 10);

/** Solicitudes a la IA del mes y del día (HU-23). Cada intento de generación es una solicitud. */
function consumo(d) {
  const mes = mesActual();
  const dia = hoy();
  let solicitudesMes = 0;
  let solicitudesHoy = 0;
  let filasMes = 0;
  const todas = [...d.lotes.flatMap((l) => l.fichas), ...d.individuales.map((f) => ({ ...f, intentos: 1 }))];
  todas.forEach((f) => {
    if (!f.terminada) return;
    if (mesDe(f.terminada) === mes) {
      solicitudesMes += f.intentos || 1;
      if (f.estado === 'completada') filasMes++;
    }
    if (diaDe(f.terminada) === dia) solicitudesHoy += f.intentos || 1;
  });
  return { solicitudesMes, solicitudesHoy, filasMes };
}

export function crearMockApi(obtenerUid, obtenerEmail = () => null) {
  const uid = () => {
    const u = obtenerUid();
    if (!u) throw new ApiError('Tu sesión expiró. Vuelve a iniciar sesión.', 401);
    if (datos(u).suspendido && !esAdmin(obtenerEmail())) {
      throw new ApiError('Tu cuenta está suspendida. Escríbenos a soporte para reactivarla.', 403);
    }
    return u;
  };

  /* ---------- Panel de administración (modo demostración) ---------- */
  const soloAdmin = () => {
    uid();
    if (!esAdmin(obtenerEmail())) throw new ApiError('No tienes permisos de administración para ver esta sección.', 403);
  };
  const clientes = () => Object.values(leer('cuentas', {})).filter((c) => !esAdmin(c.email));
  const auditar = (accion, objetivo = '', detalle = '') => {
    const log = leer('auditoria', []);
    log.unshift({ id: nuevoId(), fecha: Date.now(), admin: obtenerEmail() || '', accion, objetivo, detalle });
    guardar('auditoria', log.slice(0, 100));
  };
  const precioDe = (p) => Number(String(p.price).replace(/\D/g, '')) || 0;
  function filaUsuario(c) {
    const d = datos(c.uid);
    d.lotes.forEach(avanzar);
    const uso = calcularUso(d);
    const plan = plans.find((p) => p.id === d.plan) || plans[0];
    return {
      uid: c.uid,
      email: c.email,
      negocio: c.negocio || '',
      plan: plan.id,
      nombrePlan: plan.name,
      limite: plan.limite,
      usadas: uso.usadas,
      porcentajeUso: Math.round((uso.usadas / plan.limite) * 1000) / 10,
      solicitudesMes: consumo(d).solicitudesMes,
      cargas: d.lotes.length,
      creado: c.creado || null,
      ultimoAcceso: c.ultimoAcceso || null,
      suspendido: Boolean(d.suspendido),
    };
  }
  function clienteOError(id) {
    const c = clientes().find((x) => x.uid === id);
    if (!c) throw new ApiError('No encontramos ese usuario.', 404);
    return c;
  }

  return {
    async descargarPlantilla() {
      plantillaLocal();
    },

    /** POST /api/lotes · recibe el archivo y devuelve el informe de validación. */
    async crearLote(archivo) {
      const u = uid();
      const errorArchivo = validarArchivo(archivo);
      if (errorArchivo) throw new ApiError(errorArchivo, 400);

      let contenido;
      try {
        contenido = await leerArchivo(archivo);
      } catch {
        throw new ApiError('No pudimos leer el archivo. Verifica que no esté dañado ni protegido con contraseña.', 400);
      }
      const v = validarContenido(contenido);
      if (v.error) throw new ApiError(v.error, 422);

      await esperar(600);
      const d = datos(u);
      const lote = {
        id: nuevoId('l_'),
        nombreArchivo: archivo.name,
        creado: Date.now(),
        estado: 'validado',
        columnas: contenido.columnas,
        filas: contenido.filas,
        validacion: { total: v.total, filasValidas: v.filasValidas, filasConError: v.filasConError },
        filasSinProcesar: [],
        fichas: contenido.filas
          .filter((f) => v.filasValidas.includes(f.numero))
          .map((f) => ({
            id: nuevoId('f_'),
            numero: f.numero,
            nombre: f.valores.nombre_producto,
            estado: 'sin_procesar',
            intentos: 0,
          })),
        inicio: null,
        fin: null,
      };
      d.lotes.unshift(lote);
      guardarDatos(u, d);
      return detalle(lote);
    },

    /** POST /api/lotes/:id/procesar · verifica el límite del plan (HU-22) e inicia el lote. */
    async procesarLote(id, { cantidad } = {}) {
      const u = uid();
      const { d, lote } = obtener(u, id);
      if (lote.estado !== 'validado') throw new ApiError('Esta carga ya fue procesada.', 409);

      const requeridas = lote.fichas.length;
      const { disponibles } = calcularUso(d);
      if (requeridas > disponibles && cantidad == null) throw new LimiteError(disponibles, requeridas);

      const n = Math.min(requeridas, cantidad ?? requeridas, disponibles);
      if (n <= 0) throw new LimiteError(disponibles, requeridas);

      const elegidas = lote.fichas.slice(0, n).map((f) => f.numero);
      lote.filasSinProcesar = lote.fichas.slice(n).map((f) => f.numero);
      lote.fichas = lote.fichas.slice(0, n);
      iniciarFilas(lote, elegidas);
      guardarDatos(u, d);
      return detalle(lote);
    },

    /** GET /api/lotes/:id · estado, avance y fichas. */
    async obtenerLote(id) {
      const u = uid();
      const { d, lote } = obtener(u, id);
      if (avanzar(lote)) guardarDatos(u, d);
      return detalle(lote);
    },

    /** POST /api/lotes/:id/reprocesar · solo las filas con error (HU-13). */
    async reprocesarLote(id) {
      const u = uid();
      const { d, lote } = obtener(u, id);
      const conError = lote.fichas.filter((f) => f.estado === 'error').map((f) => f.numero);
      if (!conError.length) throw new ApiError('Esta carga no tiene filas con error.', 409);
      const { disponibles } = calcularUso(d);
      if (conError.length > disponibles) throw new LimiteError(disponibles, conError.length);
      iniciarFilas(lote, conError);
      guardarDatos(u, d);
      return detalle(lote);
    },

    /** GET /api/lotes/:id/resultado · archivo con columnas originales + generadas (HU-12, HU-24). */
    async descargarResultado(id, formato = 'xlsx') {
      const { lote } = obtener(uid(), id);
      if (resumen(lote).expirado) {
        throw new ApiError('Este archivo fue eliminado por la política de retención de 90 días.', 410);
      }
      resultadoLocal({ ...lote, formato });
    },

    /** GET /api/lotes · historial de los últimos 90 días (HU-18). */
    async listarLotes() {
      const u = uid();
      const d = datos(u);
      let cambio = false;
      d.lotes.forEach((l) => {
        if (avanzar(l)) cambio = true;
      });
      if (cambio) guardarDatos(u, d);
      return d.lotes.map(resumen).filter((l) => !l.expirado);
    },

    /** PATCH /api/fichas/:id · edición manual (HU-16). */
    async editarFicha(loteId, fichaId, cambios) {
      const u = uid();
      const { d, lote } = obtener(u, loteId);
      const ficha = lote.fichas.find((f) => f.id === fichaId);
      if (!ficha) throw new ApiError('No encontramos esa ficha.', 404);
      if (cambios.titulo_seo != null && cambios.titulo_seo.length > 70) {
        throw new ApiError('El título no puede superar los 70 caracteres.', 422);
      }
      Object.assign(ficha, cambios, { editada: true });
      guardarDatos(u, d);
      await esperar(250);
      return detalle(lote).fichas.find((f) => f.id === fichaId);
    },

    /** GET /api/uso · contador de filas del mes (HU-20). */
    async obtenerUso() {
      const u = uid();
      const d = datos(u);
      d.lotes.forEach(avanzar);
      guardarDatos(u, d);
      return calcularUso(d);
    },

    /** POST /api/fichas · ficha individual sin cargar archivo (HU-14). */
    async generarFichaIndividual(valores) {
      const u = uid();
      const d = datos(u);
      if (calcularUso(d).disponibles <= 0) {
        throw new LimiteError(0, 1);
      }
      await esperar(1400);
      const ficha = {
        id: nuevoId('f_'),
        origen: 'individual',
        creado: Date.now(),
        terminada: Date.now(),
        estado: 'completada',
        nombre: valores.nombre_producto,
        valores,
        ...generarFicha(valores),
      };
      d.individuales.unshift(ficha);
      guardarDatos(u, d);
      const { valores: _v, ...publica } = ficha;
      return publica;
    },

    /** GET /api/productos?q= · historial de fichas de los últimos 90 días (HU-19). */
    async listarProductos(busqueda = '') {
      const u = uid();
      const d = datos(u);
      d.lotes.forEach(avanzar);
      const limite = Date.now() - RETENCION_DIAS * 864e5;
      const q = busqueda.trim().toLowerCase();
      const deLotes = d.lotes.flatMap((l) =>
        l.fichas
          .filter((f) => f.estado === 'completada')
          .map((f) => ({
            id: f.id,
            nombre: f.nombre,
            titulo_seo: f.titulo_seo,
            descripcion: f.descripcion,
            etiquetas: f.etiquetas,
            editada: !!f.editada,
            terminada: f.terminada,
            origen: 'lote',
            loteId: l.id,
            nombreArchivo: l.nombreArchivo,
            numero: f.numero,
          }))
      );
      const individuales = d.individuales.map(({ valores, ...f }) => ({ ...f, origen: 'individual' }));
      await esperar(200);
      return [...deLotes, ...individuales]
        .filter((f) => f.terminada >= limite && (!q || f.nombre.toLowerCase().includes(q)))
        .sort((a, b) => b.terminada - a.terminada);
    },

    /** PATCH /api/fichas/:id para fichas individuales (HU-16 aplicado a HU-19). */
    async editarFichaIndividual(fichaId, cambios) {
      const u = uid();
      const d = datos(u);
      const ficha = d.individuales.find((f) => f.id === fichaId);
      if (!ficha) throw new ApiError('No encontramos esa ficha.', 404);
      if (cambios.titulo_seo != null && cambios.titulo_seo.length > 70) {
        throw new ApiError('El título no puede superar los 70 caracteres.', 422);
      }
      Object.assign(ficha, cambios, { editada: true });
      guardarDatos(u, d);
      await esperar(250);
      const { valores, ...publica } = ficha;
      return publica;
    },

    /** DELETE /api/cuenta · elimina los archivos y fichas del usuario (RNF-06). */
    async eliminarDatos() {
      const u = uid();
      await esperar(500);
      borrar(`datos.${u}`);
    },

    /** GET /api/admin/consumo · consumo de la IA por usuario en el mes (HU-23). */
    async consumoAdmin() {
      const u = uid();
      const cuentas = Object.values(leer('cuentas', {}));
      const email = obtenerEmail();
      if (!esAdmin(email)) {
        throw new ApiError('No tienes permisos de administración para ver esta sección.', 403);
      }
      await esperar(300);
      // Con Firebase activo, las cuentas no están en el navegador: se muestra al menos la sesión actual.
      if (!cuentas.some((c) => c.uid === u)) cuentas.push({ uid: u, email, negocio: '' });
      // Las cuentas de administración no son clientes: no se listan ni suman al consumo.
      const usuarios = cuentas.filter((c) => !esAdmin(c.email)).map((c) => {
        const d = datos(c.uid);
        d.lotes.forEach(avanzar);
        const plan = plans.find((p) => p.id === d.plan) || plans[0];
        const k = consumo(d);
        return {
          uid: c.uid,
          negocio: c.negocio,
          email: c.email,
          plan: plan.name,
          limite: plan.limite,
          ...k,
          porcentajeCuotaDiaria: Math.round((k.solicitudesHoy / CUOTA_DIARIA_IA) * 1000) / 10,
        };
      });
      const total = usuarios.reduce(
        (t, x) => ({
          solicitudesMes: t.solicitudesMes + x.solicitudesMes,
          solicitudesHoy: t.solicitudesHoy + x.solicitudesHoy,
          filasMes: t.filasMes + x.filasMes,
        }),
        { solicitudesMes: 0, solicitudesHoy: 0, filasMes: 0 }
      );
      return {
        mes: mesActual(),
        cuotaDiaria: CUOTA_DIARIA_IA,
        total: { ...total, porcentajeCuotaDiaria: Math.round((total.solicitudesHoy / CUOTA_DIARIA_IA) * 1000) / 10 },
        usuarios: usuarios.sort((a, b) => b.solicitudesMes - a.solicitudesMes),
      };
    },

    /** GET /api/admin/usuarios */
    async adminUsuarios() {
      soloAdmin();
      await esperar(250);
      return clientes().map(filaUsuario).sort((a, b) => (b.creado || 0) - (a.creado || 0));
    },

    /** PATCH /api/admin/usuarios/:uid */
    async adminActualizarUsuario(id, { plan, suspendido } = {}) {
      soloAdmin();
      const c = clienteOError(id);
      const d = datos(id);
      await esperar(300);
      if (plan !== undefined) {
        const nuevo = plans.find((p) => p.id === plan);
        if (!nuevo) throw new ApiError('Plan no válido.', 400);
        const antes = plans.find((p) => p.id === d.plan) || plans[0];
        if (nuevo.id !== antes.id) {
          d.plan = nuevo.id;
          auditar('Cambiar plan', c.email, `${antes.name} → ${nuevo.name}`);
        }
      }
      if (suspendido !== undefined) {
        d.suspendido = Boolean(suspendido);
        auditar(d.suspendido ? 'Suspender cuenta' : 'Reactivar cuenta', c.email);
      }
      guardarDatos(id, d);
      return filaUsuario(c);
    },

    /** POST /api/admin/usuarios/:uid/reiniciar-uso */
    async adminReiniciarUso(id) {
      soloAdmin();
      const c = clienteOError(id);
      const d = datos(id);
      const antes = calcularUso(d).usadas;
      d.reinicio = { mes: mesActual(), t: Date.now() };
      guardarDatos(id, d);
      auditar('Reiniciar contador del mes', c.email, `${antes} filas → 0 (${mesActual()})`);
      await esperar(250);
      return filaUsuario(c);
    },

    /** GET /api/admin/metricas */
    async adminMetricas() {
      soloAdmin();
      await esperar(300);
      const mes = mesActual();
      const hoyN = Number(hoy().slice(8));
      const porDia = Object.fromEntries(
        Array.from({ length: hoyN }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`).map((d) => [d, { dia: d, fichas: 0, errores: 0, solicitudes: 0 }])
      );
      const planesM = plans.map((p) => ({ id: p.id, nombre: p.name, precio: precioDe(p), clientes: 0 }));
      let suspendidos = 0, completadas = 0, errores = 0, duracion = 0, medidos = 0, filasMes = 0, solicitudesMes = 0;
      const cercaDelLimite = [];
      clientes().forEach((c) => {
        const fila = filaUsuario(c);
        const d = datos(c.uid);
        if (fila.suspendido) suspendidos++;
        else planesM.find((p) => p.id === fila.plan).clientes++;
        const k = consumo(d);
        filasMes += k.filasMes;
        solicitudesMes += k.solicitudesMes;
        if (fila.usadas / fila.limite >= 0.8) {
          cercaDelLimite.push({ uid: c.uid, email: c.email, negocio: c.negocio || '', plan: fila.nombrePlan, usadas: fila.usadas, limite: fila.limite });
        }
        d.lotes.forEach((l) => {
          if (l.fin && mesDe(l.fin) === mes && l.duracionMs) {
            duracion += l.duracionMs;
            medidos += l.fichas.length;
          }
          l.fichas.forEach((f) => {
            if (!f.terminada || mesDe(f.terminada) !== mes) return;
            const dd = porDia[diaDe(f.terminada)];
            if (dd) dd.solicitudes += f.intentos || 1;
            if (f.estado === 'completada') { completadas++; if (dd) dd.fichas++; }
            if (f.estado === 'error') { errores++; if (dd) dd.errores++; }
          });
        });
        d.individuales.forEach((f) => {
          if (!f.terminada || mesDe(f.terminada) !== mes) return;
          completadas++;
          const dd = porDia[diaDe(f.terminada)];
          if (dd) { dd.fichas++; dd.solicitudes++; }
        });
      });
      return {
        mes,
        clientes: planesM.reduce((t, p) => t + p.clientes, 0) + suspendidos,
        suspendidos,
        planes: planesM,
        ingresosMensuales: planesM.reduce((t, p) => t + p.clientes * p.precio, 0),
        filasMes,
        solicitudesMes,
        fichasMes: completadas,
        erroresMes: errores,
        tasaError: completadas + errores ? Math.round((errores / (completadas + errores)) * 1000) / 10 : 0,
        tiempoPromedioMs: medidos ? Math.round(duracion / medidos) : null,
        porDia: Object.values(porDia),
        cercaDelLimite,
      };
    },

    /** GET /api/admin/lotes-con-error */
    async adminLotesConError() {
      soloAdmin();
      await esperar(250);
      const lista = [];
      clientes().forEach((c) => {
        const d = datos(c.uid);
        d.lotes.forEach((l) => {
          avanzar(l);
          const fallidas = l.fichas.filter((f) => f.estado === 'error');
          if (!fallidas.length || ['en_cola', 'procesando'].includes(l.estado)) return;
          lista.push({
            uid: c.uid, email: c.email, negocio: c.negocio || '', loteId: l.id, nombreArchivo: l.nombreArchivo, creado: l.creado,
            completadas: l.fichas.filter((f) => f.estado === 'completada').length,
            conError: fallidas.length,
            motivos: [...new Set(fallidas.map((f) => f.error).filter(Boolean))].slice(0, 3),
          });
        });
        guardarDatos(c.uid, d);
      });
      return lista.sort((a, b) => b.creado - a.creado);
    },

    /** POST /api/admin/lotes/:uid/:loteId/reprocesar */
    async adminReprocesar(id, loteId) {
      soloAdmin();
      const c = clienteOError(id);
      const { d, lote } = obtener(id, loteId);
      const numeros = lote.fichas.filter((f) => f.estado === 'error').map((f) => f.numero);
      if (!numeros.length) throw new ApiError('Esta carga no tiene filas con error.', 409);
      iniciarFilas(lote, numeros);
      guardarDatos(id, d);
      auditar('Reprocesar lote', c.email, `${lote.nombreArchivo} (${lote.id})`);
      await esperar(300);
      return detalle(lote);
    },

    /** GET /api/admin/estado */
    async adminEstado() {
      soloAdmin();
      const t0 = Date.now();
      await esperar(200);
      let solicitudesHoy = 0;
      let pendientes = 0;
      clientes().forEach((c) => {
        const d = datos(c.uid);
        solicitudesHoy += consumo(d).solicitudesHoy;
        pendientes += d.lotes.filter((l) => ['en_cola', 'procesando'].includes(l.estado)).length;
      });
      return {
        repositorio: { nombre: 'navegador (demo)', ok: true, latenciaMs: Date.now() - t0 },
        ia: { nombre: 'simulada' },
        cola: { pendientes },
        cuota: { solicitudesHoy, cuotaDiaria: CUOTA_DIARIA_IA, porcentaje: Math.round((solicitudesHoy / CUOTA_DIARIA_IA) * 1000) / 10 },
        servidor: { inicio: null, activoSeg: null, node: 'navegador' },
      };
    },

    /** GET /api/admin/exportar */
    async adminExportar(formato = 'xlsx') {
      soloAdmin();
      const mes = mesActual();
      const f = (t) => (t ? new Date(t).toISOString().slice(0, 10) : '');
      const encabezado = ['Negocio', 'Correo', 'Plan', 'Límite', 'Filas usadas', '% del plan', 'Solicitudes IA', 'Cargas', 'Registro', 'Último acceso', 'Estado'];
      const filas = clientes().map(filaUsuario).map((u) => [
        u.negocio, u.email, u.nombrePlan, u.limite, u.usadas, u.porcentajeUso, u.solicitudesMes, u.cargas, f(u.creado), f(u.ultimoAcceso), u.suspendido ? 'Suspendida' : 'Activa',
      ]);
      auditar('Exportar consumo', '', `${mes} · ${formato}`);
      descargarTabla([encabezado, ...filas], `consumo_inventarioia_${mes}`, formato, `Consumo ${mes}`);
    },

    /** GET /api/admin/auditoria */
    async adminAuditoria() {
      soloAdmin();
      await esperar(200);
      return leer('auditoria', []);
    },

    /** POST /api/planes/cambiar · cambio de plan simulado, sin cobro (HU-21). */
    async cambiarPlan(planId) {
      const u = uid();
      if (!plans.some((p) => p.id === planId)) throw new ApiError('Plan no válido.', 400);
      await esperar(700);
      const d = datos(u);
      d.plan = planId;
      guardarDatos(u, d);
      return calcularUso(d);
    },
  };
}
