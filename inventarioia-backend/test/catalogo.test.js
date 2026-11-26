/**
 * Pruebas del flujo completo con repositorio en memoria e IA simulada.
 * Ejecutar con:  npm test
 * Cada prueba indica el criterio de aceptación que verifica.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearRepositorioMemoria } from '../src/repositories/memoria.js';
import { crearServicioUso } from '../src/services/uso.js';
import { crearProcesador } from '../src/services/procesamiento.js';
import { crearCatalogo } from '../src/services/catalogo.js';
import { crearIA, normalizarFicha, parsearRespuesta, contarPalabras } from '../src/services/ia.js';
import { leerArchivo } from '../src/services/archivos.js';
import { LimiteError } from '../src/lib/errores.js';

const silencio = { warn() {}, error() {} };

function csv(filas) {
  const enc = 'nombre_producto;categoria_rubro;caracteristicas;material';
  return Buffer.from([enc, ...filas].join('\r\n'), 'utf8');
}
const archivo = (buffer, nombre = 'catalogo.csv') => ({ buffer, originalname: nombre, size: buffer.length });
const productos = (n) => Array.from({ length: n }, (_, i) => `Producto ${i + 1};Vestuario / Básicos;Algodón, talla única;Algodón`);

function entorno({ ia } = {}) {
  const repo = crearRepositorioMemoria();
  const uso = crearServicioUso(repo);
  const procesador = crearProcesador({
    repo,
    ia: ia || crearIA({ tipo: 'simulada', demoraMs: 0 }),
    uso,
    filasPorSolicitud: 10,
    pausaMs: 0,
    reintentos: 1,
    esperaCuotaMs: 0,
    log: silencio,
  });
  const catalogo = crearCatalogo({ repo, uso, procesador });
  return { repo, uso, procesador, catalogo };
}

const UID = 'u1';
async function conUsuario(e, plan = 'gratuito') {
  await e.repo.guardarUsuario(UID, { email: 'camila@tienda.cl', negocio: 'Tienda Camila', plan, creado: Date.now() });
}

test('HU-07: informa número de fila y motivo, y separa las filas válidas', async () => {
  const e = entorno();
  await conUsuario(e);
  const buf = csv([...productos(3), ';Vestuario;Algodón;', 'Polera;Vestuario;;Algodón']);
  const lote = await e.catalogo.crearLote(UID, archivo(buf));
  assert.equal(lote.estado, 'validado');
  assert.deepEqual(lote.validacion.filasValidas, [2, 3, 4]);
  assert.deepEqual(lote.validacion.filasConError, [
    { numero: 5, motivo: 'Falta nombre_producto' },
    { numero: 6, motivo: 'Falta caracteristicas' },
  ]);
  assert.equal(lote.fichas.length, 3);
});

test('HU-06/RNF-07: rechaza formato y columnas faltantes con mensaje claro', async () => {
  const e = entorno();
  await conUsuario(e);
  await assert.rejects(e.catalogo.crearLote(UID, archivo(Buffer.from('x'), 'catalogo.pdf')), /Formato no permitido/);
  await assert.rejects(
    e.catalogo.crearLote(UID, archivo(Buffer.from('producto;precio\r\nA;1'))),
    /Faltan columnas obligatorias: nombre_producto, categoria_rubro, caracteristicas/
  );
  const muchas = csv(productos(201));
  await assert.rejects(e.catalogo.crearLote(UID, archivo(muchas)), /límite es de 200/);
});

test('CSV guardado por Excel en ANSI (windows-1252) conserva las tildes', async () => {
  const latin1 = Buffer.from('nombre_producto;categoria_rubro;caracteristicas\r\nPolerón;Vestuario;Algodón', 'latin1');
  const { filas } = await leerArchivo(latin1, 'ansi.csv');
  assert.equal(filas[0].valores.nombre_producto, 'Polerón');
  assert.equal(filas[0].valores.caracteristicas, 'Algodón');
});

test('HU-08 a HU-12, HU-20: procesa el lote, cumple los criterios y descuenta solo las exitosas', async () => {
  const e = entorno();
  await conUsuario(e);
  const lote = await e.catalogo.crearLote(UID, archivo(csv(productos(18))));
  const enCola = await e.catalogo.procesarLote(UID, lote.id);
  assert.equal(enCola.estado, 'en_cola');
  assert.equal((await e.uso.obtener(UID)).usadas, 18, 'las filas quedan reservadas al iniciar');

  await e.procesador.esperarCola();
  const fin = await e.catalogo.detalleLote(UID, lote.id);
  assert.equal(fin.estado, 'completado');
  assert.equal(fin.progreso, 100);
  assert.equal(fin.completadas, 18);
  assert.ok(fin.duracionMs >= 0);
  for (const f of fin.fichas) {
    assert.ok(f.titulo_seo.length <= 70, 'RF-10: título ≤ 70');
    assert.ok(contarPalabras(f.descripcion) >= 40, 'RF-09: descripción ≥ 40 palabras');
    assert.ok(f.etiquetas.length >= 3, 'RF-11: ≥ 3 etiquetas');
  }
  const uso = await e.uso.obtener(UID);
  assert.deepEqual([uso.usadas, uso.disponibles], [18, 12]);

  const salida = await e.catalogo.resultadoLote(UID, lote.id, 'csv');
  const lineas = salida.buffer.toString('utf8').replace(/^﻿/, '').split('\r\n');
  assert.equal(lineas[0], 'nombre_producto;categoria_rubro;caracteristicas;material;titulo_seo;descripcion;etiquetas');
  assert.equal(lineas.length, 19, 'RF-12: mismas filas y orden');
  assert.ok(lineas[1].startsWith('Producto 1;'));
});

test('HU-22: avisa el límite y permite procesar solo las filas disponibles', async () => {
  const e = entorno();
  await conUsuario(e);
  const lote = await e.catalogo.crearLote(UID, archivo(csv(productos(40))));
  await assert.rejects(e.catalogo.procesarLote(UID, lote.id), (err) => {
    assert.ok(err instanceof LimiteError);
    assert.deepEqual([err.extra.disponibles, err.extra.requeridas], [30, 40]);
    return true;
  });
  const parcial = await e.catalogo.procesarLote(UID, lote.id, { cantidad: 30 });
  assert.equal(parcial.fichas.length, 30);
  assert.equal(parcial.filasSinProcesar.length, 10);
  await e.procesador.esperarCola();
  assert.equal((await e.uso.obtener(UID)).disponibles, 0);
});

test('HU-13 y HU-20: las filas con error no descuentan y se reprocesan sin duplicar', async () => {
  let llamada = 0;
  const iaInestable = {
    nombre: 'prueba',
    async generar(prods) {
      llamada++;
      // La primera solicitud omite la fila del segundo producto.
      return prods
        .filter((p, i) => !(llamada === 1 && i === 1))
        .map((p) => ({
          fila: p.fila,
          titulo_seo: `Título de ${p.nombre_producto}`,
          descripcion: Array(45).fill('palabra').join(' '),
          etiquetas: ['uno', 'dos', 'tres'],
        }));
    },
  };
  const e = entorno({ ia: iaInestable });
  await conUsuario(e);
  const lote = await e.catalogo.crearLote(UID, archivo(csv(productos(5))));
  await e.catalogo.procesarLote(UID, lote.id);
  await e.procesador.esperarCola();
  let d = await e.catalogo.detalleLote(UID, lote.id);
  assert.equal(d.estado, 'con_errores');
  assert.deepEqual([d.completadas, d.conError], [4, 1]);
  assert.equal((await e.uso.obtener(UID)).usadas, 4, 'la fila fallida no descuenta');

  const generadas = d.fichas.filter((f) => f.estado === 'completada').map((f) => f.titulo_seo);
  await e.catalogo.reprocesarLote(UID, lote.id);
  await e.procesador.esperarCola();
  d = await e.catalogo.detalleLote(UID, lote.id);
  assert.equal(d.estado, 'completado');
  assert.deepEqual([d.completadas, d.conError], [5, 0]);
  assert.equal(llamada, 2, 'el reproceso hace una sola solicitud con la fila fallida');
  assert.deepEqual(
    d.fichas.filter((f) => generadas.includes(f.titulo_seo)).length,
    4,
    'no se regeneran las fichas ya listas'
  );
  assert.equal((await e.uso.obtener(UID)).usadas, 5);
});

test('Cuota agotada: tras los reintentos las filas quedan con error y no descuentan', async () => {
  const iaSinCuota = {
    nombre: 'sin cuota',
    async generar() {
      const err = new Error('RESOURCE_EXHAUSTED');
      err.status = 429;
      throw err;
    },
  };
  const e = entorno({ ia: iaSinCuota });
  await conUsuario(e);
  const lote = await e.catalogo.crearLote(UID, archivo(csv(productos(3))));
  await e.catalogo.procesarLote(UID, lote.id);
  await e.procesador.esperarCola();
  const d = await e.catalogo.detalleLote(UID, lote.id);
  assert.equal(d.conError, 3);
  assert.match(d.fichas[0].error, /límite de solicitudes/);
  assert.equal((await e.uso.obtener(UID)).usadas, 0);
});

test('HU-16: edita la ficha y la edición aparece en la descarga', async () => {
  const e = entorno();
  await conUsuario(e);
  const lote = await e.catalogo.crearLote(UID, archivo(csv(productos(2))));
  await e.catalogo.procesarLote(UID, lote.id);
  await e.procesador.esperarCola();
  const { fichas } = await e.catalogo.detalleLote(UID, lote.id);
  await assert.rejects(e.catalogo.editarFichaDeLote(UID, lote.id, fichas[0].id, { titulo_seo: 'x'.repeat(71) }), /70 caracteres/);
  const f = await e.catalogo.editarFichaDeLote(UID, lote.id, fichas[0].id, { titulo_seo: 'Título editado', etiquetas: 'a, b' });
  assert.equal(f.editada, true);
  const salida = (await e.catalogo.resultadoLote(UID, lote.id, 'csv')).buffer.toString('utf8');
  assert.match(salida, /Título editado/);
});

test('HU-14/HU-15/HU-19: ficha individual, validación y búsqueda en el historial', async () => {
  const e = entorno();
  await conUsuario(e);
  await assert.rejects(e.catalogo.generarIndividual(UID, { nombre_producto: 'Gorro' }), /Faltan datos obligatorios/);
  const f = await e.catalogo.generarIndividual(UID, {
    nombre_producto: 'Gorro beanie',
    categoria_rubro: 'Accesorios',
    caracteristicas: 'Doble capa, talla única',
  });
  assert.equal(f.origen, 'individual');
  assert.equal((await e.uso.obtener(UID)).usadas, 1);
  assert.equal((await e.catalogo.listarProductos(UID, 'beanie')).length, 1);
  assert.equal((await e.catalogo.listarProductos(UID, 'inexistente')).length, 0);
});

test('HU-14: sin filas disponibles no genera la ficha', async () => {
  const e = entorno();
  await conUsuario(e);
  await e.repo.sumarUso(UID, (await e.uso.obtener(UID)).mes, { filas: 30 });
  await assert.rejects(
    e.catalogo.generarIndividual(UID, { nombre_producto: 'A', categoria_rubro: 'B', caracteristicas: 'C' }),
    LimiteError
  );
});

test('HU-21 y HU-23: cambio de plan y consumo por usuario', async () => {
  const e = entorno();
  await conUsuario(e);
  const nuevo = await e.uso.cambiarPlan(UID, 'pro');
  assert.equal(nuevo.limite, 1500);
  await e.catalogo.generarIndividual(UID, { nombre_producto: 'A', categoria_rubro: 'B', caracteristicas: 'C, D' });
  const c = await e.catalogo.consumoAdmin();
  assert.equal(c.usuarios[0].solicitudesMes, 1);
  assert.equal(c.usuarios[0].filasMes, 1);
  assert.equal(c.total.solicitudesHoy, 1);
});

test('RNF-06: eliminar datos borra lotes, fichas y uso', async () => {
  const e = entorno();
  await conUsuario(e);
  await e.catalogo.crearLote(UID, archivo(csv(productos(2))));
  await e.catalogo.eliminarDatos(UID);
  assert.equal((await e.catalogo.listarLotes(UID)).length, 0);
  assert.equal(await e.repo.obtenerUsuario(UID), null);
});

test('Respuesta de la IA: tolera bloques de código y valida criterios', () => {
  assert.deepEqual(parsearRespuesta('```json\n[{"fila":2}]\n```'), [{ fila: 2 }]);
  assert.equal(normalizarFicha({ titulo_seo: 'T', descripcion: 'corta', etiquetas: ['a', 'b', 'c'] }).ok, false);
  const largo = normalizarFicha({ titulo_seo: 'Palabra '.repeat(15), descripcion: 'x '.repeat(50), etiquetas: 'a,b,c' });
  assert.equal(largo.ok, true);
  assert.ok(largo.ficha.titulo_seo.length <= 70);
});
