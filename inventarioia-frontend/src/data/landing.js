/**
 * Contenido de la página de inicio.
 * Se mantiene separado de los componentes para poder ajustar textos,
 * planes y preguntas sin tocar el marcado.
 * Fuente: Informe de Formulación y Diseño TIHI63 (InventarioIA).
 */

export const navLinks = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#funcionalidades', label: 'Funcionalidades' },
  { href: '#planes', label: 'Planes' },
  { href: '#preguntas', label: 'Preguntas' },
];

/* Resultados de la encuesta aplicada a pymes (n = 30) */
export const stats = [
  { value: '21 min', label: 'tarda en promedio redactar una sola ficha de producto' },
  { value: '34', label: 'productos nuevos publica al mes una pyme promedio' },
  { value: '≈12 h', label: 'al mes se van solo en escribir títulos y descripciones' },
  { value: '< 5 min', label: 'para procesar un lote de 100 productos con InventarioIA' },
];

export const steps = [
  {
    icon: 'download',
    title: 'Descarga la plantilla',
    text: 'Usa nuestra plantilla Excel o adapta tu propia planilla con nombre, categoría y características de cada producto.',
  },
  {
    icon: 'upload',
    title: 'Sube tu archivo',
    text: 'Carga tu catálogo en .xlsx o .csv. Validamos columnas y filas antes de procesar y te decimos exactamente qué corregir.',
  },
  {
    icon: 'sparkles',
    title: 'Recíbelo listo para publicar',
    text: 'Descarga el mismo archivo con tres columnas nuevas: título SEO, descripción comercial y etiquetas para cada producto.',
  },
];

export const features = [
  {
    icon: 'search',
    title: 'Títulos optimizados para SEO',
    text: 'Hasta 70 caracteres, con palabras clave relevantes para que tus productos aparezcan en los buscadores.',
  },
  {
    icon: 'text',
    title: 'Descripciones comerciales',
    text: 'Textos persuasivos en español, adaptados al rubro de tu negocio y a los datos que ingresaste.',
  },
  {
    icon: 'tag',
    title: 'Etiquetas automáticas',
    text: 'Al menos tres etiquetas por producto para clasificar tu catálogo en tiendas, marketplaces y redes sociales.',
  },
  {
    icon: 'table',
    title: 'Tu archivo, tu formato',
    text: 'Conservamos tus columnas y el orden de las filas, para que puedas volver a importarlo sin rehacer nada.',
  },
  {
    icon: 'edit',
    title: 'Edita antes de descargar',
    text: 'Revisa cada ficha, ajusta lo que quieras y reprocesa solo las filas que quedaron con error.',
  },
  {
    icon: 'bolt',
    title: 'Fichas individuales',
    text: '¿Solo un producto? Usa el formulario rápido y copia el resultado al portapapeles con un clic.',
  },
  {
    icon: 'history',
    title: 'Historial de cargas',
    text: 'Consulta tus lotes anteriores, vuelve a descargarlos o expórtalos en CSV cuando lo necesites.',
  },
  {
    icon: 'shield',
    title: 'Tus datos, protegidos',
    text: 'Solo tú accedes a tus archivos. Se eliminan automáticamente a los 90 días y puedes borrar tu cuenta cuando quieras.',
  },
];

/* Ejemplo de transformación para la sección de demostración */
export const demoProduct = {
  input: {
    nombre_producto: 'Polerón oversize algodón',
    categoria_rubro: 'Vestuario / Ropa urbana',
    caracteristicas: 'Algodón perchado, capucha, bolsillo canguro, tallas S a XL',
    material: '80% algodón, 20% poliéster',
    precio: '24.990',
  },
  output: {
    titulo: 'Polerón Oversize de Algodón con Capucha · Unisex S a XL',
    descripcion:
      'Comodidad y estilo urbano en una sola prenda. Este polerón oversize de algodón perchado es suave por dentro, abriga sin pesar y tiene capucha y bolsillo canguro para el día a día. Su corte holgado combina con jeans, joggers o calzas, y está disponible en tallas S a XL para que encuentres tu calce ideal.',
    etiquetas: ['polerón oversize', 'ropa urbana', 'polerón con capucha', 'algodón', 'unisex'],
  },
};

/* Propuesta preliminar de planes (valores referenciales, CLP IVA incluido).
   Todos los planes incluyen las mismas funcionalidades; se diferencian
   por la cantidad de filas (productos) procesadas al mes. */
export const plans = [
  {
    id: 'gratuito',
    limite: 30,
    name: 'Gratuito',
    price: '$0',
    period: 'para siempre',
    rows: '30',
    description: 'Para probar el servicio con parte de tu catálogo.',
    cta: 'Comenzar gratis',
    highlighted: false,
  },
  {
    id: 'emprende',
    limite: 300,
    name: 'Emprende',
    price: '$6.990',
    period: 'al mes',
    rows: '300',
    description: 'Para negocios que reponen stock y publican productos nuevos cada mes.',
    cta: 'Elegir Emprende',
    highlighted: true,
    badge: 'Recomendado',
  },
  {
    id: 'pro',
    limite: 1500,
    name: 'Pro',
    price: '$14.990',
    period: 'al mes',
    rows: '1.500',
    description: 'Para catálogos amplios o que se renuevan completos cada temporada.',
    cta: 'Elegir Pro',
    highlighted: false,
  },
];

export const planIncludes = [
  'Carga de archivos .xlsx y .csv',
  'Título SEO, descripción y etiquetas',
  'Edición y reprocesamiento de filas',
  'Fichas individuales',
  'Historial y exportación CSV',
];

export const faqs = [
  {
    q: '¿Necesito saber escribir instrucciones para la IA?',
    a: 'No. Solo completas tu planilla con los datos que ya tienes (nombre, categoría y características). InventarioIA se encarga del resto.',
  },
  {
    q: '¿Qué formatos de archivo aceptan?',
    a: 'Archivos Excel (.xlsx) y CSV (.csv) de hasta 200 filas y 5 MB por carga. Si tu catálogo es más grande, puedes procesarlo en varias cargas.',
  },
  {
    q: '¿Se modifica el archivo que subo?',
    a: 'No. Recibes el mismo archivo con tus columnas y el orden original de las filas, más tres columnas nuevas: título, descripción y etiquetas.',
  },
  {
    q: '¿Cuánto se demora en procesar mi catálogo?',
    a: 'Un lote de 100 productos se completa en menos de 5 minutos. Mientras tanto puedes seguir navegando: te mostramos el avance en tiempo real.',
  },
  {
    q: '¿Qué pasa si un producto queda con error?',
    a: 'El sistema marca las filas con problemas y te indica qué falta. Puedes corregirlas y reprocesar solo esas filas, sin volver a cargar todo el archivo.',
  },
  {
    q: '¿Cómo pago mi suscripción?',
    a: 'Los planes de pago se contratan mensualmente a través de Mercado Pago. Puedes cambiar o cancelar tu plan cuando quieras desde tu panel.',
  },
];
