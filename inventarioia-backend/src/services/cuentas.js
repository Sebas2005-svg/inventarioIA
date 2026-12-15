/**
 * Cuentas de Firebase Authentication para el panel de administración:
 * fecha de registro, último acceso y suspensión de cuentas.
 *
 * crearCuentasMemoria() tiene la misma interfaz y se usa en las pruebas.
 */

/** @param {import('firebase-admin/auth').Auth} auth */
export function crearCuentasFirebase(auth) {
  return {
    /** Devuelve un Map uid → { creado, ultimoAcceso, suspendido } (fechas en ms). */
    async listar() {
      const info = new Map();
      let pagina;
      do {
        const r = await auth.listUsers(1000, pagina);
        r.users.forEach((u) => {
          info.set(u.uid, {
            creado: Date.parse(u.metadata.creationTime) || null,
            ultimoAcceso: Date.parse(u.metadata.lastRefreshTime || u.metadata.lastSignInTime) || null,
            suspendido: u.disabled,
          });
        });
        pagina = r.pageToken;
      } while (pagina);
      return info;
    },

    /** Suspende o reactiva la cuenta. Al suspender, se cierran sus sesiones abiertas. */
    async suspender(uid, suspendido) {
      await auth.updateUser(uid, { disabled: suspendido });
      if (suspendido) await auth.revokeRefreshTokens(uid);
    },
  };
}

export function crearCuentasMemoria() {
  const estado = new Map();
  return {
    async listar() {
      return new Map([...estado].map(([uid, e]) => [uid, { ...e }]));
    },
    async suspender(uid, suspendido) {
      estado.set(uid, { ...(estado.get(uid) || { creado: null, ultimoAcceso: null }), suspendido });
    },
  };
}
