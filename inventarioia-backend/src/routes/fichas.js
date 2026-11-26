import { Router } from 'express';

/** /api/fichas (individuales · HU-14, HU-15) y /api/productos (HU-19) */
export function rutasFichas({ catalogo }) {
  const r = Router();
  r.post('/fichas', async (req, res) => res.status(201).json(await catalogo.generarIndividual(req.usuario.uid, req.body)));
  r.patch('/fichas/:id', async (req, res) =>
    res.json(await catalogo.editarIndividual(req.usuario.uid, req.params.id, req.body || {}))
  );
  r.get('/productos', async (req, res) => res.json(await catalogo.listarProductos(req.usuario.uid, req.query.q || '')));
  return r;
}
