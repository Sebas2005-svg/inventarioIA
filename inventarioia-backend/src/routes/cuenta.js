import { Router } from 'express';
import { soloAdmin } from '../middleware/autenticacion.js';

/** /api/uso (HU-20), /api/planes/cambiar (HU-21), /api/cuenta (RNF-06), /api/admin/consumo (HU-23) */
export function rutasCuenta({ catalogo, uso }) {
  const r = Router();
  r.get('/uso', async (req, res) => res.json(await uso.obtener(req.usuario.uid)));
  r.post('/planes/cambiar', async (req, res) => res.json(await uso.cambiarPlan(req.usuario.uid, req.body?.plan)));
  r.delete('/cuenta', async (req, res) => {
    await catalogo.eliminarDatos(req.usuario.uid);
    res.status(204).end();
  });
  r.get('/admin/consumo', soloAdmin, async (_req, res) => res.json(await catalogo.consumoAdmin()));
  return r;
}
