/**
 * Repositorio EN MEMORIA.
 * Misma interfaz que el repositorio de Firestore. Se usa en las pruebas
 * automáticas y para desarrollar sin base de datos (REPOSITORIO=memoria).
 * Los datos se pierden al reiniciar el servidor.
 */
import { randomUUID } from 'node:crypto';

const copia = (x) => (x == null ? x : structuredClone(x));

export function crearRepositorioMemoria() {
  const auditoria = [];
  const usuarios = new Map(); // uid -> { datos, uso: Map(mes -> uso), lotes: Map(id -> {lote, fichas: Map}), individuales: Map }

  const u = (uid) => {
    if (!usuarios.has(uid)) {
      usuarios.set(uid, { datos: null, uso: new Map(), lotes: new Map(), individuales: new Map() });
    }
    return usuarios.get(uid);
  };

  return {
    nombre: 'memoria',

    /* ---------- Usuarios ---------- */
    async obtenerUsuario(uid) {
      return copia(usuarios.get(uid)?.datos ?? null);
    },
    async guardarUsuario(uid, datos) {
      const x = u(uid);
      x.datos = { ...(x.datos || {}), ...copia(datos), uid };
      return copia(x.datos);
    },
    async listarUsuarios() {
      return [...usuarios.values()].filter((x) => x.datos).map((x) => copia(x.datos));
    },

    /* ---------- Uso mensual ---------- */
    async obtenerUso(uid, mes) {
      return copia(u(uid).uso.get(mes) ?? { filas: 0, reservadas: 0, solicitudes: 0, porDia: {} });
    },
    async sumarUso(uid, mes, { filas = 0, reservadas = 0, solicitudes = 0, dia } = {}) {
      const x = u(uid);
      const actual = x.uso.get(mes) ?? { filas: 0, reservadas: 0, solicitudes: 0, porDia: {} };
      actual.filas += filas;
      actual.reservadas += reservadas;
      actual.solicitudes += solicitudes;
      if (dia && solicitudes) actual.porDia[dia] = (actual.porDia[dia] || 0) + solicitudes;
      x.uso.set(mes, actual);
    },

    async reiniciarFilas(uid, mes) {
      const x = u(uid);
      const actual = x.uso.get(mes) ?? { filas: 0, reservadas: 0, solicitudes: 0, porDia: {} };
      actual.filas = 0;
      x.uso.set(mes, actual);
    },

    /* ---------- Auditoría de administración ---------- */
    async registrarAuditoria(entrada) {
      auditoria.push({ ...copia(entrada), id: randomUUID() });
    },
    async listarAuditoria(limite = 100) {
      return auditoria.slice().sort((a, b) => b.fecha - a.fecha).slice(0, limite).map(copia);
    },

    /* ---------- Lotes ---------- */
    async crearLote(uid, datos) {
      const id = randomUUID();
      u(uid).lotes.set(id, { lote: { ...copia(datos), id }, fichas: new Map() });
      return { ...copia(datos), id };
    },
    async obtenerLote(uid, id) {
      return copia(u(uid).lotes.get(id)?.lote ?? null);
    },
    async actualizarLote(uid, id, cambios) {
      const l = u(uid).lotes.get(id);
      if (l) Object.assign(l.lote, copia(cambios));
    },
    async listarLotes(uid) {
      return [...u(uid).lotes.values()].map((l) => copia(l.lote)).sort((a, b) => b.creado - a.creado);
    },
    async eliminarLote(uid, id) {
      u(uid).lotes.delete(id);
    },

    /* ---------- Fichas de un lote ---------- */
    async crearFichas(uid, loteId, fichas) {
      const l = u(uid).lotes.get(loteId);
      return fichas.map((f) => {
        const id = randomUUID();
        l.fichas.set(id, { ...copia(f), id });
        return { ...copia(f), id };
      });
    },
    async listarFichas(uid, loteId) {
      const l = u(uid).lotes.get(loteId);
      return l ? [...l.fichas.values()].map(copia).sort((a, b) => a.numero - b.numero) : [];
    },
    async obtenerFicha(uid, loteId, id) {
      return copia(u(uid).lotes.get(loteId)?.fichas.get(id) ?? null);
    },
    async actualizarFicha(uid, loteId, id, cambios) {
      const f = u(uid).lotes.get(loteId)?.fichas.get(id);
      if (f) Object.assign(f, copia(cambios));
    },
    async eliminarFichas(uid, loteId, ids) {
      const l = u(uid).lotes.get(loteId);
      ids.forEach((id) => l?.fichas.delete(id));
    },

    /* ---------- Fichas individuales ---------- */
    async crearIndividual(uid, datos) {
      const id = randomUUID();
      u(uid).individuales.set(id, { ...copia(datos), id });
      return { ...copia(datos), id };
    },
    async obtenerIndividual(uid, id) {
      return copia(u(uid).individuales.get(id) ?? null);
    },
    async actualizarIndividual(uid, id, cambios) {
      const f = u(uid).individuales.get(id);
      if (f) Object.assign(f, copia(cambios));
    },
    async listarIndividuales(uid) {
      return [...u(uid).individuales.values()].map(copia);
    },
    async eliminarIndividual(uid, id) {
      u(uid).individuales.delete(id);
    },

    /* ---------- Cuenta ---------- */
    async eliminarDatosUsuario(uid) {
      usuarios.delete(uid);
    },
  };
}
