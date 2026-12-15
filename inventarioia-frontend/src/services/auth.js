/**
 * Servicio de autenticación (HU-01 a HU-04).
 *
 * Expone la misma interfaz con dos implementaciones:
 *  - Firebase Authentication, cuando el proyecto está configurado en .env.
 *  - Modo demostración, que guarda las cuentas en el navegador
 *    (la contraseña se guarda como hash SHA-256 con sal, nunca en texto plano).
 *
 * Usuario devuelto: { uid, email, negocio }
 */
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { firebaseAuth } from './firebase';
import { leer, guardar, borrar, nuevoId, esperar } from './demo/storage';

export class AuthError extends Error {}

/* Mensajes en español. En el inicio de sesión el error es genérico (HU-02):
   no indica si el correo o la contraseña son los incorrectos. */
const MENSAJES = {
  'auth/email-already-in-use': 'Ya existe una cuenta registrada con ese correo.',
  'auth/invalid-email': 'El correo no tiene un formato válido.',
  'auth/weak-password': 'La contraseña es demasiado débil.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
  'auth/network-request-failed': 'No hay conexión. Revisa tu internet e inténtalo de nuevo.',
  'auth/requires-recent-login': 'Por seguridad, cierra sesión, vuelve a ingresar e inténtalo de nuevo.',
};

function traducir(error) {
  return new AuthError(MENSAJES[error?.code] || 'Ocurrió un error inesperado. Inténtalo de nuevo.');
}

const aUsuario = (u) => (u ? { uid: u.uid, email: u.email, negocio: u.displayName || '' } : null);

/* ------------------------------------------------------------------ */
/*  Implementación con Firebase                                        */
/* ------------------------------------------------------------------ */
const firebaseImpl = {
  async registrar({ negocio, email, password }) {
    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      await updateProfile(cred.user, { displayName: negocio });
      return aUsuario({ ...cred.user, displayName: negocio });
    } catch (e) {
      throw traducir(e);
    }
  },
  async iniciarSesion({ email, password }) {
    try {
      const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
      return aUsuario(cred.user);
    } catch (e) {
      throw traducir(e);
    }
  },
  async cerrarSesion() {
    await signOut(firebaseAuth);
  },
  async recuperarContrasena(email) {
    try {
      await sendPasswordResetEmail(firebaseAuth, email);
    } catch (e) {
      // No revelamos si el correo existe: solo informamos errores de formato o red.
      if (e?.code === 'auth/invalid-email' || e?.code === 'auth/network-request-failed') throw traducir(e);
    }
  },
  suscribir(callback) {
    return onAuthStateChanged(firebaseAuth, (u) => callback(aUsuario(u)));
  },
  async obtenerToken() {
    return firebaseAuth.currentUser ? firebaseAuth.currentUser.getIdToken() : null;
  },
  uidActual() {
    return firebaseAuth.currentUser?.uid ?? null;
  },
  emailActual() {
    return firebaseAuth.currentUser?.email ?? null;
  },
  /** Confirma la contraseña antes de una acción sensible (Firebase lo exige para borrar la cuenta). */
  async reautenticar(password) {
    const u = firebaseAuth.currentUser;
    try {
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password));
    } catch (e) {
      if (e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password') {
        throw new AuthError('La contraseña no es correcta.');
      }
      throw traducir(e);
    }
  },
  /** RNF-06 · Elimina la cuenta (llamar después de reautenticar). */
  async eliminarCuenta() {
    try {
      await deleteUser(firebaseAuth.currentUser);
    } catch (e) {
      throw traducir(e);
    }
  },
};

/* ------------------------------------------------------------------ */
/*  Implementación del modo demostración                               */
/* ------------------------------------------------------------------ */
const suscriptores = new Set();

async function hash(password, sal) {
  const datos = new TextEncoder().encode(sal + password);
  const digest = await crypto.subtle.digest('SHA-256', datos);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function sesionActual() {
  const uid = leer('sesion');
  if (!uid) return null;
  const cuenta = Object.values(leer('cuentas', {})).find((c) => c.uid === uid);
  return cuenta ? { uid: cuenta.uid, email: cuenta.email, negocio: cuenta.negocio } : null;
}

function notificar() {
  const u = sesionActual();
  suscriptores.forEach((cb) => cb(u));
}

const demoImpl = {
  async registrar({ negocio, email, password }) {
    await esperar(500);
    const correo = email.trim().toLowerCase();
    const cuentas = leer('cuentas', {});
    if (cuentas[correo]) throw new AuthError(MENSAJES['auth/email-already-in-use']);
    const sal = nuevoId();
    const ahora = Date.now();
    const cuenta = { uid: nuevoId('u_'), email: correo, negocio, sal, hash: await hash(password, sal), creado: ahora, ultimoAcceso: ahora };
    cuentas[correo] = cuenta;
    guardar('cuentas', cuentas);
    guardar('sesion', cuenta.uid);
    notificar();
    return sesionActual();
  },
  async iniciarSesion({ email, password }) {
    await esperar(400);
    const cuenta = leer('cuentas', {})[email.trim().toLowerCase()];
    if (!cuenta || cuenta.hash !== (await hash(password, cuenta.sal))) {
      throw new AuthError(MENSAJES['auth/invalid-credential']);
    }
    const cuentas = leer('cuentas', {});
    cuentas[cuenta.email] = { ...cuenta, ultimoAcceso: Date.now() };
    guardar('cuentas', cuentas);
    guardar('sesion', cuenta.uid);
    notificar();
    return sesionActual();
  },
  async cerrarSesion() {
    borrar('sesion');
    notificar();
  },
  async recuperarContrasena() {
    // En modo demo no se envían correos; la pantalla muestra el mismo mensaje que en producción.
    await esperar(500);
  },
  suscribir(callback) {
    suscriptores.add(callback);
    callback(sesionActual());
    return () => suscriptores.delete(callback);
  },
  async obtenerToken() {
    return leer('sesion');
  },
  uidActual() {
    return leer('sesion');
  },
  emailActual() {
    return sesionActual()?.email ?? null;
  },
  async reautenticar(password) {
    await esperar(300);
    const uid = leer('sesion');
    const cuenta = Object.values(leer('cuentas', {})).find((c) => c.uid === uid);
    if (!cuenta || cuenta.hash !== (await hash(password, cuenta.sal))) {
      throw new AuthError('La contraseña no es correcta.');
    }
  },
  async eliminarCuenta() {
    const uid = leer('sesion');
    const cuentas = leer('cuentas', {});
    const correo = Object.keys(cuentas).find((k) => cuentas[k].uid === uid);
    delete cuentas[correo];
    guardar('cuentas', cuentas);
    borrar('sesion');
    notificar();
  },
};

export const auth = firebaseAuth ? firebaseImpl : demoImpl;
