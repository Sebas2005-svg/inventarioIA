import { config } from '../config.js';
import { crearRepositorioMemoria } from './memoria.js';

/** Devuelve el repositorio configurado (REPOSITORIO=firestore | memoria). */
export async function crearRepositorio(tipo = config.repositorio) {
  if (tipo === 'memoria') return crearRepositorioMemoria();
  const { firestore } = await import('../firebase.js');
  const { crearRepositorioFirestore } = await import('./firestore.js');
  const db = firestore();
  db.settings({ ignoreUndefinedProperties: true });
  return crearRepositorioFirestore(db);
}
