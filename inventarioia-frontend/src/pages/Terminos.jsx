import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import './Legal.css';

/** Términos de uso del servicio. Texto base del prototipo: revisar antes de producción. */
export default function Terminos() {
  return (
    <>
      <Navbar />
      <main className="legal container">
        <h1>Términos de uso</h1>
        <p className="legal__fecha">Versión preliminar del prototipo · Proyecto de Integración TIHI63</p>

        <h2>1. El servicio</h2>
        <p>
          InventarioIA genera títulos, descripciones y etiquetas para productos a partir de los datos que el usuario carga
          en un archivo .xlsx o .csv, o en el formulario de ficha individual, mediante inteligencia artificial.
        </p>

        <h2>2. Cuenta</h2>
        <p>
          Para usar el servicio necesitas una cuenta con un correo válido. Eres responsable de mantener tu contraseña en
          reserva y de la actividad que se realice con tu cuenta.
        </p>

        <h2>3. Planes y límites</h2>
        <p>
          Cada plan permite procesar una cantidad de filas (productos) por mes calendario. Las filas que fallan no se
          descuentan. Los planes de pago se renuevan mensualmente y puedes cambiarlos o cancelarlos desde «Mi plan».
        </p>

        <h2>4. Contenido generado</h2>
        <p>
          El contenido es generado automáticamente y puede contener errores. Te recomendamos revisarlo antes de
          publicarlo; puedes editar cada ficha desde la plataforma. El contenido generado a partir de tus datos te
          pertenece.
        </p>

        <h2>5. Uso aceptable</h2>
        <p>
          No está permitido cargar información de terceros sin autorización, contenido ilegal o archivos diseñados para
          dañar la plataforma.
        </p>

        <h2>6. Datos personales</h2>
        <p>
          El tratamiento de tus datos se describe en la <Link to="/privacidad">política de privacidad</Link>.
        </p>
      </main>
      <Footer />
    </>
  );
}
