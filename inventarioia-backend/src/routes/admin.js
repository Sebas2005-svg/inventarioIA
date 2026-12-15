import { Router } from 'express';
import { soloAdmin } from '../middleware/autenticacion.js';
import { enviarArchivo } from './descargas.js';

/**
 * /api/admin · Panel de administración (HU-23 y extensiones).
 * Todas las rutas exigen una cuenta de administración (ADMIN_EMAILS o custom claim admin).
 */
export function rutasAdmin({ catalogo, admin }) {
  const r = Router();
  r.use(soloAdmin);
  const quien = (req) => req.usuario;

  r.get('/consumo', async (_req, res) => res.json(await catalogo.consumoAdmin()));

  // Gestión de usuarios
  r.get('/usuarios', async (_req, res) => res.json(await admin.listarUsuarios()));
  r.patch('/usuarios/:uid', async (req, res) =>
    res.json(await admin.actualizarUsuario(quien(req), req.params.uid, req.body || {}))
  );
  r.post('/usuarios/:uid/reiniciar-uso', async (req, res) => res.json(await admin.reiniciarUso(quien(req), req.params.uid)));

  // Métricas del negocio
  r.get('/metricas', async (_req, res) => res.json(await admin.metricas()));

  // Soporte y monitoreo
  r.get('/lotes-con-error', async (_req, res) => res.json(await admin.lotesConError()));
  r.post('/lotes/:uid/:loteId/reprocesar', async (req, res) =>
    res.json(await admin.reprocesar(quien(req), req.params.uid, req.params.loteId))
  );
  r.get('/estado', async (_req, res) => res.json(await admin.estado()));

  // Exportar y auditoría
  r.get('/exportar', async (req, res) => enviarArchivo(res, await admin.exportar(quien(req), req.query.formato)));
  r.get('/auditoria', async (_req, res) => res.json(await admin.listarAuditoria()));

  return r;
}
