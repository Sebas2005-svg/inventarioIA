/**
 * Repositorio sobre Cloud Firestore (patrón repositorio: la lógica de negocio
 * no conoce Firestore, solo esta interfaz).
 *
 * Estructura:
 *   usuarios/{uid}                                  datos del usuario y plan
 *   usuarios/{uid}/uso/{AAAA-MM}                    contador mensual (filas, reservadas, solicitudes, porDia)
 *   usuarios/{uid}/lotes/{loteId}                   lote: columnas, filas originales, validación, estado
 *   usuarios/{uid}/lotes/{loteId}/fichas/{fichaId}  ficha generada por fila
 *   usuarios/{uid}/individuales/{fichaId}           fichas del formulario individual
 *   auditoria/{id}                                  acciones del panel de administración
 *
 * Al estar todo bajo usuarios/{uid}, las reglas de seguridad aíslan cada
 * cuenta (RNF-05).
 */
import { FieldValue } from 'firebase-admin/firestore';

const LIMITE_LOTE = 400; // máximo de operaciones por lote de escritura (Firestore admite 500)

export function crearRepositorioFirestore(db) {
  const usuario = (uid) => db.collection('usuarios').doc(uid);
  const lotes = (uid) => usuario(uid).collection('lotes');
  const fichas = (uid, loteId) => lotes(uid).doc(loteId).collection('fichas');
  const individuales = (uid) => usuario(uid).collection('individuales');

  const leerDoc = async (ref) => {
    const s = await ref.get();
    return s.exists ? { ...s.data(), id: s.id } : null;
  };
  const leerTodos = async (q) => (await q.get()).docs.map((d) => ({ ...d.data(), id: d.id }));

  async function borrarColeccion(ref) {
    for (;;) {
      const snap = await ref.limit(LIMITE_LOTE).get();
      if (snap.empty) return;
      const batch = db.batch();
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }

  return {
    nombre: 'firestore',

    /* ---------- Usuarios ---------- */
    async obtenerUsuario(uid) {
      const u = await leerDoc(usuario(uid));
      return u ? { ...u, uid } : null;
    },
    async guardarUsuario(uid, datos) {
      await usuario(uid).set({ ...datos, uid }, { merge: true });
      return this.obtenerUsuario(uid);
    },
    async listarUsuarios() {
      return (await leerTodos(db.collection('usuarios'))).map((u) => ({ ...u, uid: u.id }));
    },

    /* ---------- Uso mensual ---------- */
    async obtenerUso(uid, mes) {
      const u = await leerDoc(usuario(uid).collection('uso').doc(mes));
      return { filas: 0, reservadas: 0, solicitudes: 0, porDia: {}, ...(u || {}) };
    },
    async sumarUso(uid, mes, { filas = 0, reservadas = 0, solicitudes = 0, dia } = {}) {
      const cambios = {
        filas: FieldValue.increment(filas),
        reservadas: FieldValue.increment(reservadas),
        solicitudes: FieldValue.increment(solicitudes),
      };
      if (dia && solicitudes) cambios.porDia = { [dia]: FieldValue.increment(solicitudes) };
      await usuario(uid).collection('uso').doc(mes).set(cambios, { merge: true });
    },

    async reiniciarFilas(uid, mes) {
      await usuario(uid).collection('uso').doc(mes).set({ filas: 0 }, { merge: true });
    },

    /* ---------- Auditoría de administración ---------- */
    async registrarAuditoria(entrada) {
      await db.collection('auditoria').add(entrada);
    },
    listarAuditoria: (limite = 100) => leerTodos(db.collection('auditoria').orderBy('fecha', 'desc').limit(limite)),

    /* ---------- Lotes ---------- */
    async crearLote(uid, datos) {
      const ref = lotes(uid).doc();
      await ref.set(datos);
      return { ...datos, id: ref.id };
    },
    obtenerLote: (uid, id) => leerDoc(lotes(uid).doc(id)),
    async actualizarLote(uid, id, cambios) {
      await lotes(uid).doc(id).update(cambios);
    },
    listarLotes: (uid) => leerTodos(lotes(uid).orderBy('creado', 'desc')),
    async eliminarLote(uid, id) {
      await borrarColeccion(fichas(uid, id));
      await lotes(uid).doc(id).delete();
    },

    /* ---------- Fichas de un lote ---------- */
    async crearFichas(uid, loteId, lista) {
      const creadas = [];
      for (let i = 0; i < lista.length; i += LIMITE_LOTE) {
        const batch = db.batch();
        lista.slice(i, i + LIMITE_LOTE).forEach((f) => {
          const ref = fichas(uid, loteId).doc();
          batch.set(ref, f);
          creadas.push({ ...f, id: ref.id });
        });
        await batch.commit();
      }
      return creadas;
    },
    listarFichas: (uid, loteId) => leerTodos(fichas(uid, loteId).orderBy('numero')),
    obtenerFicha: (uid, loteId, id) => leerDoc(fichas(uid, loteId).doc(id)),
    async actualizarFicha(uid, loteId, id, cambios) {
      await fichas(uid, loteId).doc(id).update(cambios);
    },
    async eliminarFichas(uid, loteId, ids) {
      const batch = db.batch();
      ids.forEach((id) => batch.delete(fichas(uid, loteId).doc(id)));
      await batch.commit();
    },

    /* ---------- Fichas individuales ---------- */
    async crearIndividual(uid, datos) {
      const ref = individuales(uid).doc();
      await ref.set(datos);
      return { ...datos, id: ref.id };
    },
    obtenerIndividual: (uid, id) => leerDoc(individuales(uid).doc(id)),
    async actualizarIndividual(uid, id, cambios) {
      await individuales(uid).doc(id).update(cambios);
    },
    listarIndividuales: (uid) => leerTodos(individuales(uid)),
    async eliminarIndividual(uid, id) {
      await individuales(uid).doc(id).delete();
    },

    /* ---------- Cuenta (RNF-06) ---------- */
    async eliminarDatosUsuario(uid) {
      // recursiveDelete borra el documento y todas sus subcolecciones.
      await db.recursiveDelete(usuario(uid));
    },
  };
}
