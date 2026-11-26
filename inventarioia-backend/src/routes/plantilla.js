import { Router } from 'express';
import { generarPlantilla } from '../services/archivos.js';
import { enviarArchivo } from './descargas.js';

/** GET /api/plantilla · RF-05 (pública) */
export function rutasPlantilla() {
  const r = Router();
  r.get('/', async (_req, res) => {
    enviarArchivo(res, {
      buffer: await generarPlantilla(),
      nombre: 'plantilla_inventarioia.xlsx',
      tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  });
  return r;
}
