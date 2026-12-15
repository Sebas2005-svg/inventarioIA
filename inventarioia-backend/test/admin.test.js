/**
 * Pruebas del panel de administración con repositorio en memoria e IA simulada.
 * Ejecutar con:  npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearRepositorioMemoria } from '../src/repositories/memoria.js';
import { crearServicioUso } from '../src/services/uso.js';
import { crearProcesador } from '../src/services/procesamiento.js';
import { crearCatalogo } from '../src/services/catalogo.js';
import { crearIA } from '../src/services/ia.js';
import { crearAdmin } from '../src/services/admin.js';
import { crearCuentasMemoria } from '../src/services/cuentas.js';
import { crearApp } from '../src/app.js';
import { config } from '../src/config.js';
import { diaDe } from '../src/lib/fechas.js';

const ADMIN = { uid: 'adm', email: 'admin@inventarioia.cl' };
if (!config.adminEmails.includes(ADMIN.email)) config.adminEmails.push(ADMIN.email);

const silencio = { warn() {}, error() {} };
const csv = (n) =>
  Buffer.from(
    ['nombre_producto;categoria_rubro;caracteristicas', ...Array.from({ length: n }, (_, i) => `Producto ${i + 1};Hogar;Madera, hecho a mano`)].join('\r\n'),
    'utf8'
  );
const archivo = (n) => ({ buffer: csv(n), originalname: 'catalogo.csv', size: 100 });

function entorno({ ia } = {}) {
  const repo = crearRepositorioMemoria();
  const uso = crearServicioUso(repo);
  const procesador = crearProcesador({
    repo, uso, ia: ia || crearIA({ tipo: 'simulada', demoraMs: 0 }),
    filasPorSolicitud: 10, pausaMs: 0, reintentos: 0, esperaCuotaMs: 0, log: silencio,
  });
  const catalogo = crearCatalogo({ repo, uso, procesador });
  const cuentas = crearCuentasMemoria();
  const admin = crearAdmin({ repo, catalogo, procesador, cuentas, iaNombre: 'simulada' });
  return { repo, uso, procesador, catalogo, cuentas, admin };
}

async function preparar(e) {
  await e.repo.guardarUsuario('c1', { email: 'camila@tienda.cl', negocio: 'Tienda Camila', plan: 'emprende', creado: Date.now() });
  await e.repo.guardarUsuario('c2', { email: 'pedro@tienda.cl', negocio: 'Tienda Pedro', plan: 'gratuito', creado: Date.now() });
  await e.repo.guardarUsuario(ADMIN.uid, { email: ADMIN.email, plan: 'gratuito', creado: Date.now() });
}

async function procesar(e, uid, n) {
  const l = await e.catalogo.crearLote(uid, archivo(n));
  await e.catalogo.procesarLote(uid, l.id);
  await e.procesador.esperarCola();
  return e.catalogo.detalleLote(uid, l.id);
}

test('Admin · usuarios: lista solo clientes, con uso, plan y estado', async () => {
  const e = entorno();
  await preparar(e);
  await procesar(e, 'c2', 3);
  const lista = await e.admin.listarUsuarios();
  assert.deepEqual(lista.map((u) => u.email).sort(), ['camila@tienda.cl', 'pedro@tienda.cl']);
  const pedro = lista.find((u) => u.uid === 'c2');
  assert.equal(pedro.usadas, 3);
  assert.equal(pedro.porcentajeUso, 10);
  assert.equal(pedro.cargas, 1);
  assert.equal(pedro.suspendido, false);
});

test('Admin · cambiar plan, suspender, reactivar y reiniciar contador quedan en auditoría', async () => {
  const e = entorno();
  await preparar(e);
  await procesar(e, 'c2', 4);

  let u = await e.admin.actualizarUsuario(ADMIN, 'c2', { plan: 'pro' });
  assert.equal(u.limite, 1500);
  u = await e.admin.actualizarUsuario(ADMIN, 'c2', { suspendido: true });
  assert.equal(u.suspendido, true);
  u = await e.admin.actualizarUsuario(ADMIN, 'c2', { suspendido: false });
  assert.equal(u.suspendido, false);
  u = await e.admin.reiniciarUso(ADMIN, 'c2');
  assert.equal(u.usadas, 0);

  const log = await e.admin.listarAuditoria();
  assert.deepEqual(
    log.map((x) => x.accion).sort(),
    ['Cambiar plan', 'Reactivar cuenta', 'Reiniciar contador del mes', 'Suspender cuenta'].sort()
  );
  assert.ok(log.every((x) => x.admin === ADMIN.email && x.objetivo === 'pedro@tienda.cl'));
  await assert.rejects(() => e.admin.actualizarUsuario(ADMIN, ADMIN.uid, { plan: 'pro' }), { status: 400 });
  await assert.rejects(() => e.admin.actualizarUsuario(ADMIN, 'c2', { plan: 'oro' }), { status: 400 });
});

test('Admin · métricas: ingresos por plan, fichas del día, tasa de error y clientes cerca del límite', async () => {
  const e = entorno();
  await preparar(e);
  await procesar(e, 'c2', 25); // 25 de 30 filas: cerca del límite
  const m = await e.admin.metricas();
  assert.equal(m.clientes, 2);
  assert.equal(m.ingresosMensuales, 6990); // un cliente Emprende, uno Gratuito
  assert.equal(m.fichasMes, 25);
  assert.equal(m.tasaError, 0);
  assert.equal(m.porDia.find((d) => d.dia === diaDe()).fichas, 25);
  assert.equal(typeof m.tiempoPromedioMs, 'number');
  assert.deepEqual(m.cercaDelLimite.map((c) => c.uid), ['c2']);
});

test('Admin · soporte: lista lotes con error y los reprocesa en nombre del cliente', async () => {
  let fallar = true;
  const base = crearIA({ tipo: 'simulada', demoraMs: 0 });
  const ia = { nombre: 'prueba', generar: (p) => (fallar ? Promise.reject(new Error('caída')) : base.generar(p)) };
  const e = entorno({ ia });
  await preparar(e);
  const lote = await procesar(e, 'c1', 2);
  assert.equal(lote.estado, 'con_errores');

  const lista = await e.admin.lotesConError();
  assert.equal(lista.length, 1);
  assert.equal(lista[0].conError, 2);
  assert.ok(lista[0].motivos[0].includes('IA'));

  fallar = false;
  await e.admin.reprocesar(ADMIN, 'c1', lote.id);
  await e.procesador.esperarCola();
  assert.equal((await e.catalogo.detalleLote('c1', lote.id)).estado, 'completado');
  assert.equal((await e.admin.lotesConError()).length, 0);
  assert.equal((await e.admin.listarAuditoria())[0].accion, 'Reprocesar lote');
});

test('Admin · estado del sistema y exportación del consumo', async () => {
  const e = entorno();
  await preparar(e);
  const s = await e.admin.estado();
  assert.equal(s.repositorio.ok, true);
  assert.equal(s.cola.pendientes, 0);

  const x = await e.admin.exportar(ADMIN, 'xlsx');
  assert.ok(x.nombre.endsWith('.xlsx') && x.buffer.length > 1000);
  const c = await e.admin.exportar(ADMIN, 'csv');
  const texto = c.buffer.toString('utf8');
  assert.ok(texto.includes('camila@tienda.cl') && !texto.includes(ADMIN.email));
  assert.equal((await e.admin.listarAuditoria()).filter((a) => a.accion === 'Exportar consumo').length, 2);
});

test('Admin · HTTP: solo el administrador entra a /api/admin y una cuenta suspendida queda bloqueada', async () => {
  const e = entorno();
  await preparar(e);
  const tokens = { 'tok-admin': { uid: ADMIN.uid, email: ADMIN.email }, 'tok-c2': { uid: 'c2', email: 'pedro@tienda.cl' } };
  const verificarToken = async (t) => {
    if (!tokens[t]) throw new Error('token');
    return tokens[t];
  };
  const app = crearApp({ repo: e.repo, catalogo: e.catalogo, uso: e.uso, admin: e.admin, verificarToken, iaNombre: 'simulada' });
  const srv = app.listen(0);
  const url = `http://127.0.0.1:${srv.address().port}/api`;
  const get = (ruta, tok, opts = {}) => fetch(url + ruta, { ...opts, headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' } });
  try {
    assert.equal((await get('/admin/usuarios', 'tok-c2')).status, 403);
    assert.equal((await get('/admin/usuarios', 'tok-admin')).status, 200);
    assert.equal((await get('/uso', 'tok-c2')).status, 200);
    const r = await get('/admin/usuarios/c2', 'tok-admin', { method: 'PATCH', body: JSON.stringify({ suspendido: true }) });
    assert.equal(r.status, 200);
    const bloqueado = await get('/uso', 'tok-c2');
    assert.equal(bloqueado.status, 403);
    assert.match((await bloqueado.json()).mensaje, /suspendida/);
  } finally {
    srv.close();
  }
});
