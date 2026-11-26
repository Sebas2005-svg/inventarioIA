/** Validaciones de formularios de cuenta. Devuelven un mensaje o null. */

export const validarCorreo = (v) => {
  if (!v.trim()) return 'Ingresa tu correo.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'Ingresa un correo válido, por ejemplo nombre@negocio.cl.';
  return null;
};

export const validarContrasena = (v) => {
  if (!v) return 'Ingresa una contraseña.';
  if (v.length < 8) return 'Usa al menos 8 caracteres.';
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(v) || !/\d/.test(v)) return 'Combina letras y números.';
  return null;
};

export const validarNegocio = (v) => {
  if (!v.trim()) return 'Ingresa el nombre de tu negocio.';
  if (v.trim().length < 2) return 'El nombre es demasiado corto.';
  if (v.trim().length > 60) return 'Usa un máximo de 60 caracteres.';
  return null;
};
