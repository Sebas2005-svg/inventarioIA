/**
 * Verifica el token de Firebase Authentication (RNF-04) y deja en req.usuario
 * los datos del usuario. Crea el documento del usuario la primera vez.
 */
import { ApiError } from '../lib/errores.js';
import { config } from '../config.js';

export function autenticacion({ repo, verificarToken }) {
  return async (req, _res, next) => {
    const cabecera = req.get('Authorization') || '';
    const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
    if (!token) return next(new ApiError('Tu sesión expiró. Vuelve a iniciar sesión.', 401));

    let datos;
    try {
      datos = await verificarToken(token);
    } catch {
      return next(new ApiError('Tu sesión expiró. Vuelve a iniciar sesión.', 401));
    }

    let usuario = await repo.obtenerUsuario(datos.uid);
    if (!usuario) {
      usuario = await repo.guardarUsuario(datos.uid, {
        email: datos.email || '',
        negocio: datos.name || '',
        plan: 'gratuito',
        creado: Date.now(),
      });
    } else if (!usuario.negocio && datos.name) {
      usuario = await repo.guardarUsuario(datos.uid, { negocio: datos.name });
    }

    const esAdminCuenta = datos.admin === true || config.adminEmails.includes(String(datos.email || '').toLowerCase());
    if (usuario.suspendido && !esAdminCuenta) {
      return next(new ApiError('Tu cuenta está suspendida. Escríbenos a soporte para reactivarla.', 403));
    }

    req.usuario = {
      ...usuario,
      uid: datos.uid,
      email: datos.email || usuario.email,
      admin: esAdminCuenta,
    };
    next();
  };
}

/** HU-23 · Solo administradores (custom claim admin o correo en ADMIN_EMAILS). */
export function soloAdmin(req, _res, next) {
  if (!req.usuario?.admin) return next(new ApiError('No tienes permisos de administración para ver esta sección.', 403));
  next();
}
