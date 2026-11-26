/** Error con mensaje para el usuario y código HTTP. */
export class ApiError extends Error {
  constructor(mensaje, status = 400, extra = {}) {
    super(mensaje);
    this.status = status;
    this.extra = extra;
  }
}

/** Las filas requeridas superan las disponibles del plan (HU-22). */
export class LimiteError extends ApiError {
  constructor(disponibles, requeridas) {
    super(`Tu plan tiene ${disponibles} filas disponibles este mes y esta acción requiere ${requeridas}.`, 402, {
      disponibles,
      requeridas,
    });
  }
}

export const noEncontrado = (que = 'el recurso') => new ApiError(`No encontramos ${que}.`, 404);
