import { ApiError } from '../lib/errores.js';

/** Convierte cualquier error en { mensaje } con su código HTTP. */
export function manejarErrores(err, _req, res, _next) {
  if (err?.name === 'MulterError') {
    const mensaje =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo supera el límite de 5 MB. Divide tu catálogo en varias cargas.'
        : 'No pudimos recibir el archivo. Inténtalo de nuevo.';
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ mensaje });
  }
  if (err instanceof ApiError) {
    return res.status(err.status).json({ mensaje: err.message, ...err.extra });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'La solicitud no tiene un formato válido.' });
  }
  console.error('[Error no controlado]', err);
  res.status(500).json({ mensaje: 'Ocurrió un error inesperado en el servidor. Inténtalo de nuevo.' });
}
