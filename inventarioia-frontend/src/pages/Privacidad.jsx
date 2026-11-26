import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import './Legal.css';

/**
 * RNF-06 · Información sobre el tratamiento de datos personales.
 * Texto base para el prototipo: debe ser revisado por el equipo antes de producción.
 */
export default function Privacidad() {
  return (
    <>
      <Navbar />
      <main className="legal container">
        <h1>Política de privacidad</h1>
        <p className="legal__fecha">Versión preliminar del prototipo · Proyecto de Integración TIHI63</p>

        <h2>1. Qué datos tratamos</h2>
        <p>
          Para prestar el servicio, InventarioIA trata el nombre de tu negocio, tu correo electrónico, los archivos de
          productos que cargas, el contenido generado a partir de ellos y el registro de uso de tu plan (filas
          procesadas por mes).
        </p>

        <h2>2. Para qué los usamos</h2>
        <p>
          Usamos estos datos únicamente para crear y proteger tu cuenta, procesar tus archivos, generar las fichas de
          tus productos, controlar los límites de tu plan y darte soporte. No vendemos ni compartimos tus datos con fines
          publicitarios.
        </p>

        <h2>3. Con quién los compartimos</h2>
        <p>
          Los datos de los productos se envían a la API de Google AI Studio (Gemini) para generar el contenido. La
          autenticación, la base de datos y el almacenamiento de archivos se alojan en servicios de Google Cloud y
          Firebase. Los pagos se procesan a través de Mercado Pago; InventarioIA no almacena datos de tarjetas.
        </p>

        <h2>4. Cuánto tiempo los guardamos</h2>
        <p>
          Los archivos cargados y generados se eliminan automáticamente a los 90 días. Los datos de tu cuenta se
          conservan mientras la cuenta esté activa.
        </p>

        <h2>5. Tus derechos</h2>
        <p>
          Puedes solicitar el acceso, la rectificación o la eliminación de tu cuenta y de tus archivos escribiendo a{' '}
          <a href="mailto:contacto@inventarioia.cl">contacto@inventarioia.cl</a>. Tratamos tus datos conforme a la
          normativa chilena vigente sobre protección de datos personales.
        </p>
      </main>
      <Footer />
    </>
  );
}
