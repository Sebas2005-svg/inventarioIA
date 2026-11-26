/**
 * Generador de contenido del MODO DEMOSTRACIÓN.
 *
 * Simula la respuesta de la API de Gemini con plantillas de texto para poder
 * demostrar el flujo completo sin backend. Respeta los criterios de aceptación
 * del informe: título ≤ 70 caracteres con palabra clave (HU-10), descripción
 * ≥ 40 palabras (HU-09) y al menos 3 etiquetas (HU-11).
 * Cuando exista el backend, este archivo deja de usarse.
 */

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const capitalizar = (t) => t.replace(/(^|\s)(\p{L})/gu, (m, esp, letra) => esp + letra.toUpperCase());
const limpiar = (t) => String(t ?? '').trim().replace(/\s+/g, ' ');

function hashTexto(t) {
  let h = 0;
  for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h;
}

function recortar(texto, max) {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max + 1);
  return corte.slice(0, corte.lastIndexOf(' ')).replace(/[\s·,|-]+$/, '');
}

const listar = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;

const APERTURAS = [
  (n) => `Descubre ${n}, pensado para quienes buscan calidad y buen precio en un solo producto.`,
  (n) => `${mayuscula(n)} combina diseño, funcionalidad y durabilidad para acompañarte todos los días.`,
  (n) => `Si buscas un producto confiable, ${n} es la elección ideal para tu día a día.`,
];

const CIERRES = [
  'Es una excelente alternativa para uso personal o para regalar, con la calidad que esperas de nuestra tienda.',
  'Una compra práctica y segura que te va a acompañar por mucho tiempo. ¡Agrégalo a tu carro hoy!',
  'Ideal para renovar lo que ya tienes, con una relación precio-calidad que te va a sorprender.',
];

export function generarFicha(valores) {
  const nombre = limpiar(valores.nombre_producto);
  const nombreMin = nombre.toLowerCase();
  const categoria = limpiar(valores.categoria_rubro);
  const caracteristicas = limpiar(valores.caracteristicas)
    .split(/[,;]/)
    .map((c) => c.trim())
    .filter(Boolean);
  const material = limpiar(valores.material);
  const origen = limpiar(valores.origen);
  const publico = limpiar(valores.publico_objetivo);
  const claves = limpiar(valores.palabras_clave)
    .split(/[,;]/)
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);

  const h = hashTexto(nombre);

  /* Título SEO (≤ 70 caracteres, incluye el nombre del producto) */
  const complemento = caracteristicas[0] || material || categoria.split('/').pop().trim();
  const titulo = recortar(capitalizar(`${nombre} · ${complemento}`), 70);

  /* Descripción comercial (≥ 40 palabras) */
  const partes = [APERTURAS[h % APERTURAS.length](nombreMin)];
  if (caracteristicas.length) partes.push(`Destaca por ${listar(caracteristicas.map((c) => c.toLowerCase()))}.`);
  if (material) partes.push(`Está fabricado en ${material.toLowerCase()}, lo que asegura una buena terminación y resistencia al uso.`);
  if (origen) partes.push(`Origen: ${origen}.`);
  if (publico) partes.push(`Está especialmente pensado para ${publico.toLowerCase()}.`);
  if (categoria) partes.push(`Dentro de nuestra categoría ${categoria.toLowerCase()}, es uno de los productos más completos.`);
  partes.push(CIERRES[h % CIERRES.length]);
  const descripcion = partes.join(' ');

  /* Etiquetas (entre 3 y 6, sin repetir) */
  const candidatas = [
    ...claves,
    nombreMin.split(' ').slice(0, 2).join(' '),
    ...categoria.toLowerCase().split('/').map((c) => c.trim()),
    ...caracteristicas.slice(0, 2).map((c) => c.toLowerCase()),
    material.toLowerCase(),
  ].filter((e) => e && e.length <= 40);
  const etiquetas = [...new Set(candidatas)].slice(0, 6);
  while (etiquetas.length < 3) etiquetas.push(['nuevo', 'oferta', 'envío a todo chile'][etiquetas.length]);

  return { titulo_seo: titulo, descripcion, etiquetas };
}
