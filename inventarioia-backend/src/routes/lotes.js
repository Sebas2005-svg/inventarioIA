import { Router } from 'express';
import multer from 'multer';
import { LIMITES } from '../config.js';
import { enviarArchivo } from './descargas.js';

const subida = multer({ storage: multer.memoryStorage(), limits: { fileSize: LIMITES.maxBytes, files: 1 } });

/** /api/lotes · HU-06 a HU-13, HU-16, HU-18, HU-22, HU-24 */
export function rutasLotes({ catalogo }) {
  const r = Router();
  const uid = (req) => req.usuario.uid;

  // Multer entrega el nombre en latin1; se convierte a UTF-8 para conservar tildes.
  const nombreUtf8 = (req, _res, next) => {
    if (req.file) req.file.originalname = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    next();
  };

  r.get('/', async (req, res) => res.json(await catalogo.listarLotes(uid(req))));
  r.post('/', subida.single('archivo'), nombreUtf8, async (req, res) =>
    res.status(201).json(await catalogo.crearLote(uid(req), req.file))
  );
  r.get('/:id', async (req, res) => res.json(await catalogo.detalleLote(uid(req), req.params.id)));
  r.post('/:id/procesar', async (req, res) =>
    res.json(await catalogo.procesarLote(uid(req), req.params.id, { cantidad: req.body?.cantidad }))
  );
  r.post('/:id/reprocesar', async (req, res) => res.json(await catalogo.reprocesarLote(uid(req), req.params.id)));
  r.get('/:id/resultado', async (req, res) =>
    enviarArchivo(res, await catalogo.resultadoLote(uid(req), req.params.id, req.query.formato))
  );
  r.patch('/:loteId/fichas/:fichaId', async (req, res) =>
    res.json(await catalogo.editarFichaDeLote(uid(req), req.params.loteId, req.params.fichaId, req.body || {}))
  );
  return r;
}
