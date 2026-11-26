/** Error con mensaje listo para mostrar al usuario. */
export class ApiError extends Error {
  constructor(mensaje, status = 500) {
    super(mensaje);
    this.status = status;
  }
}

/** Las filas requeridas superan las disponibles del plan (HU-22). */
export class LimiteError extends ApiError {
  constructor(disponibles, requeridas) {
    super(`Tu plan tiene ${disponibles} filas disponibles este mes y esta carga requiere ${requeridas}.`, 402);
    this.disponibles = disponibles;
    this.requeridas = requeridas;
  }
}
