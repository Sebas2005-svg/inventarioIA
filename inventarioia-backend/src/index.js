/**
 * Punto de entrada del backend de InventarioIA.
 *   npm run dev   (reinicia al guardar cambios)
 */
import { config } from './config.js';
import { crearRepositorio } from './repositories/index.js';
import { crearIA } from './services/ia.js';
import { crearServicioUso } from './services/uso.js';
import { crearProcesador } from './services/procesamiento.js';
import { crearCatalogo } from './services/catalogo.js';
import { crearAdmin } from './services/admin.js';
import { crearCuentasFirebase } from './services/cuentas.js';
import { crearApp } from './app.js';

async function iniciar() {
  const { authAdmin } = await import('./firebase.js');
  const repo = await crearRepositorio();
  const ia = crearIA({ tipo: config.ia, apiKey: config.gemini.apiKey, modelo: config.gemini.modelo });
  const uso = crearServicioUso(repo);
  const procesador = crearProcesador({
    repo,
    ia,
    uso,
    filasPorSolicitud: config.gemini.filasPorSolicitud,
    pausaMs: config.ia === 'simulada' ? 300 : config.gemini.pausaMs,
  });
  const catalogo = crearCatalogo({ repo, uso, procesador });
  const verificarToken = (token) => authAdmin().verifyIdToken(token);
  const cuentas = crearCuentasFirebase(authAdmin());
  const admin = crearAdmin({ repo, catalogo, procesador, cuentas, iaNombre: ia.nombre });

  const app = crearApp({ repo, catalogo, uso, admin, verificarToken, iaNombre: ia.nombre });
  app.listen(config.puerto, () => {
    console.log(`\n  InventarioIA API lista en http://localhost:${config.puerto}/api`);
    console.log(`  Repositorio: ${repo.nombre} · IA: ${ia.nombre}`);
    console.log(`  Frontend permitido (CORS): ${config.corsOrigen.join(', ')}\n`);
  });

  // Retención de 90 días: limpieza al iniciar (tras 1 min) y cada 12 horas.
  const limpiar = () =>
    catalogo
      .limpiarRetencion()
      .then((n) => n && console.log(`[Retención] ${n} registros eliminados`))
      .catch((e) => console.error('[Retención]', e.message));
  setTimeout(limpiar, 60_000).unref();
  setInterval(limpiar, 12 * 3600_000).unref();
}

iniciar().catch((e) => {
  console.error(`\n  No se pudo iniciar el backend:\n  ${e.message}\n`);
  process.exit(1);
});
