import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { firebaseConfig, useFirebase } from '../config';

/**
 * Instancia de Firebase. Solo se inicializa si las variables de entorno
 * están completas (ver .env.example). En modo demostración es null.
 */
export const firebaseApp = useFirebase ? initializeApp(firebaseConfig) : null;
export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;

if (firebaseAuth) {
  firebaseAuth.languageCode = 'es';
}
