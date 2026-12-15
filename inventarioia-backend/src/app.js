/**
 * Aplicación Express. Arquitectura en capas:
 *   rutas (HTTP) → servicios (lógica de negocio) → repositorios (Firestore)
 */
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { autenticacion } from './middleware/autenticacion.js';
import { manejarErrores } from './middleware/errores.js';
import { rutasPlantilla } from './routes/plantilla.js';
import { rutasLotes } from './routes/lotes.js';
import { rutasFichas } from './routes/fichas.js';
import { rutasCuenta } from './routes/cuenta.js';
import { rutasAdmin } from './routes/admin.js';

export function crearApp({ repo, catalogo, uso, admin, verificarToken, iaNombre }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    cors({
      origin: config.corsOrigen,
      exposedHeaders: ['Content-Disposition'],
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/salud', (_req, res) => res.json({ ok: true, repositorio: repo.nombre, ia: iaNombre }));
  app.use('/api/plantilla', rutasPlantilla());

  // Todo lo demás exige un token válido de Firebase (RNF-04, RNF-05).
  app.use('/api', autenticacion({ repo, verificarToken }));
  app.use('/api/admin', rutasAdmin({ catalogo, admin }));
  app.use('/api/lotes', rutasLotes({ catalogo }));
  app.use('/api', rutasFichas({ catalogo }));
  app.use('/api', rutasCuenta({ catalogo, uso }));

  app.use('/api', (_req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada.' }));
  app.use(manejarErrores);
  return app;
}
