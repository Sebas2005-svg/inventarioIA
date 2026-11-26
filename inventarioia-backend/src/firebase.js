/**
 * Inicialización de Firebase Admin (verificación de tokens y Firestore).
 * Usa el archivo de cuenta de servicio indicado en FIREBASE_CREDENTIALS.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { config } from './config.js';

let app = null;

export function iniciarFirebase() {
  if (app) return app;
  const ruta = resolve(config.credencialesFirebase);
  if (!existsSync(ruta)) {
    throw new Error(
      `No se encontró la cuenta de servicio en ${ruta}. Descárgala desde la consola de Firebase ` +
        '(Configuración del proyecto > Cuentas de servicio > Generar nueva clave privada) y guárdala con ese nombre.'
    );
  }
  const credenciales = JSON.parse(readFileSync(ruta, 'utf8'));
  app = initializeApp({ credential: cert(credenciales), projectId: credenciales.project_id });
  return app;
}

export const authAdmin = () => getAuth(iniciarFirebase());
export const firestore = () => getFirestore(iniciarFirebase());
