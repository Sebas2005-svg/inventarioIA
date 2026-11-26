/**
 * Generación de contenido con IA (RF-09, RF-10, RF-11).
 *
 * Generación AGRUPADA: en cada solicitud se envían varios productos (por
 * defecto 10) y Gemini responde un arreglo JSON con una ficha por fila. Así
 * se reduce el número de solicitudes y se respeta la cuota de la capa gratuita
 * (RNF-09).
 *
 * IA=simulada usa textos de plantilla y no llama a Gemini.
 */
import { generarFichaSimulada } from '../lib/generadorSimulado.js';
import { esperar } from '../lib/fechas.js';

export const INSTRUCCIONES = `Eres redactor comercial de InventarioIA, un servicio que escribe fichas de producto para microempresas y pymes chilenas.
Para CADA producto recibido genera:
- "titulo_seo": título optimizado para buscadores, de máximo 70 caracteres, que incluya el nombre del producto o una palabra clave relevante. Si el producto trae "palabras_clave", úsalas.
- "descripcion": descripción comercial en español de Chile (neutro, sin modismos), entre 60 y 120 palabras, persuasiva y coherente SOLO con los datos entregados. No inventes medidas, certificaciones ni datos que no aparezcan. No menciones el precio. Adapta el tono a la categoría o rubro y al público objetivo si viene.
- "etiquetas": arreglo de 3 a 6 etiquetas en minúsculas, útiles para clasificar el producto en una tienda en línea.
Responde ÚNICAMENTE con un arreglo JSON, sin texto adicional ni bloques de código, con un objeto por producto y en el mismo orden:
[{"fila": <número de fila recibido>, "titulo_seo": "...", "descripcion": "...", "etiquetas": ["...", "..."]}]`;

const CAMPOS = ['nombre_producto', 'categoria_rubro', 'caracteristicas', 'material', 'origen', 'precio', 'publico_objetivo', 'palabras_clave'];

/** Arma la lista de productos que se envía a la IA (solo campos con datos). */
export function productoParaIA(numero, valores) {
  const p = { fila: numero };
  CAMPOS.forEach((c) => {
    const v = String(valores[c] ?? '').trim();
    if (v) p[c] = v.slice(0, 500);
  });
  return p;
}

export const contarPalabras = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;

function recortar(texto, max) {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max + 1);
  const i = corte.lastIndexOf(' ');
  return (i > 20 ? corte.slice(0, i) : texto.slice(0, max)).replace(/[\s·,|:;-]+$/, '');
}

/**
 * Valida y normaliza la respuesta de una fila según los criterios de aceptación.
 * @returns {{ ok: true, ficha } | { ok: false, error: string }}
 */
export function normalizarFicha(raw) {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'La IA no devolvió contenido para este producto.' };
  let titulo = String(raw.titulo_seo ?? raw.titulo ?? '').replace(/\s+/g, ' ').trim();
  const descripcion = String(raw.descripcion ?? '').replace(/\s+\n/g, '\n').trim();
  let etiquetas = Array.isArray(raw.etiquetas) ? raw.etiquetas : String(raw.etiquetas ?? '').split(',');
  etiquetas = [...new Set(etiquetas.map((e) => String(e).trim().toLowerCase()).filter(Boolean))].slice(0, 8);

  if (!titulo) return { ok: false, error: 'La IA no generó el título.' };
  titulo = recortar(titulo, 70); // RF-10: máximo 70 caracteres
  if (contarPalabras(descripcion) < 40) return { ok: false, error: 'La descripción generada fue demasiado corta.' }; // RF-09
  if (etiquetas.length < 3) return { ok: false, error: 'La IA generó menos de 3 etiquetas.' }; // RF-11

  return { ok: true, ficha: { titulo_seo: titulo, descripcion, etiquetas } };
}

/** Extrae el arreglo JSON de la respuesta (tolera bloques ```json). */
export function parsearRespuesta(texto) {
  const limpio = String(texto || '')
    .replace(/^\s*```(?:json)?/i, '')
    .replace(/```\s*$/, '')
    .trim();
  const inicio = limpio.indexOf('[');
  const fin = limpio.lastIndexOf(']');
  if (inicio === -1 || fin === -1) throw new Error('Respuesta de la IA sin JSON válido.');
  const datos = JSON.parse(limpio.slice(inicio, fin + 1));
  if (!Array.isArray(datos)) throw new Error('La respuesta de la IA no es un arreglo.');
  return datos;
}

export const esErrorDeCuota = (e) =>
  e?.status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit|429/i.test(String(e?.message || ''));

/* ------------------------------------------------------------------ */

function crearGemini({ apiKey, modelo }) {
  if (!apiKey) throw new Error('Falta GEMINI_API_KEY en el archivo .env (o usa IA=simulada).');
  let cliente = null;
  const obtener = async () => {
    if (!cliente) {
      const { GoogleGenAI } = await import('@google/genai');
      cliente = new GoogleGenAI({ apiKey });
    }
    return cliente;
  };

  return {
    nombre: `gemini (${modelo})`,
    async generar(productos) {
      const ai = await obtener();
      const res = await ai.models.generateContent({
        model: modelo,
        contents: `Productos:\n${JSON.stringify(productos, null, 1)}`,
        config: {
          systemInstruction: INSTRUCCIONES,
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      });
      return parsearRespuesta(res.text);
    },
  };
}

function crearSimulada({ demoraMs = 300 } = {}) {
  return {
    nombre: 'simulada',
    async generar(productos) {
      await esperar(demoraMs);
      return productos.map((p) => ({ fila: p.fila, ...generarFichaSimulada(p) }));
    },
  };
}

/** @param {{tipo: 'gemini'|'simulada', apiKey?: string, modelo?: string, demoraMs?: number}} opciones */
export function crearIA(opciones) {
  return opciones.tipo === 'simulada' ? crearSimulada(opciones) : crearGemini(opciones);
}
