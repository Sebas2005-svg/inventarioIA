# InventarioIA · Backend

API de InventarioIA (Proyecto de Integración TIHI63, INACAP). Construida con **Node.js + Express**, **Firebase Admin** (verificación de tokens y Cloud Firestore) y la **API de Gemini** (Google AI Studio).

Arquitectura en capas, según el Informe de Desarrollo:

```
rutas (HTTP)  →  servicios (lógica de negocio)  →  repositorios (Firestore)
src/routes       src/services                      src/repositories
```

## Puesta en marcha (sin tarjeta de crédito)

Requisitos: Node.js 20.6 o superior y el proyecto de Firebase ya creado, con Authentication activo.

### 1. Crear la base de datos Firestore
1. En la consola de Firebase, abre **Bases de datos y almacenamiento → Firestore Database → Crear base de datos**.
2. Si te pregunta por la edición, elige **Standard**. Como ubicación, elige la más cercana: **southamerica-west1 (Santiago)** si aparece, o **southamerica-east1 (São Paulo)**. La ubicación no se puede cambiar después. Inicia en **modo de producción**.
3. Cuando termine, abre la pestaña **Reglas**, reemplaza el contenido por el de `firestore.rules` y haz clic en **Publicar**. Esas reglas bloquean el acceso directo desde navegadores; solo el backend accede a los datos.

### 2. Descargar la cuenta de servicio
1. Abre la **rueda de configuración → Configuración del proyecto → Cuentas de servicio**.
2. Haz clic en **Generar nueva clave privada → Generar clave**.
3. Guarda el archivo descargado en esta carpeta con el nombre **`serviceAccountKey.json`**.

> ⚠️ Ese archivo da acceso total al proyecto. **No lo compartas ni lo subas a GitHub.** Ya está en `.gitignore`.

### 3. Obtener la clave de Gemini
1. Entra a **aistudio.google.com** con la misma cuenta de Google.
2. Haz clic en **Get API key → Create API key** y elige el proyecto `inventarioia-36b18`.
3. Copia la clave.

### 4. Configurar y ejecutar

```bash
copy .env.example .env      # Windows (en Mac/Linux: cp)
# Abre .env y pega tu clave en GEMINI_API_KEY
npm install
npm run dev
```

Debe aparecer `InventarioIA API lista en http://localhost:8080/api`. Para probar que responde, abre `http://localhost:8080/api/salud` en el navegador.

### 5. Conectar el frontend
En el `.env` del **frontend**, completa:

```
VITE_API_URL=http://localhost:8080/api
```

Reinicia el frontend (`npm run dev`). Con eso desaparece el aviso de "Modo demostración" y todo pasa por este backend.

## Variables de entorno

| Variable | Para qué sirve |
| --- | --- |
| `PORT` | Puerto de la API (8080 por defecto). |
| `CORS_ORIGIN` | Dirección del frontend permitida (`http://localhost:5173`). |
| `FIREBASE_CREDENTIALS` | Ruta del archivo de la cuenta de servicio. |
| `GEMINI_API_KEY` | Clave de Google AI Studio. |
| `GEMINI_MODEL` | Modelo de Gemini. Revisa los modelos vigentes en ai.google.dev/models. |
| `GEMINI_FILAS_POR_SOLICITUD` | Productos por solicitud (generación agrupada). |
| `GEMINI_PAUSA_MS` | Pausa entre solicitudes, para respetar el límite por minuto de la capa gratuita. |
| `REPOSITORIO` | `firestore` (normal) o `memoria` (sin base de datos; los datos se pierden al reiniciar). |
| `IA` | `gemini` (normal) o `simulada` (textos de prueba, no gasta cuota). |
| `ADMIN_EMAILS` | Correos con acceso a `/api/admin/consumo` (HU-23). Debe coincidir con `VITE_ADMIN_EMAILS` del frontend. |
| `CUOTA_DIARIA_IA` | Solicitudes diarias del modelo, para el porcentaje del panel de administración. |

## Pruebas

```bash
npm test
```

Son 13 pruebas automáticas (`test/catalogo.test.js`) que recorren el flujo completo con el repositorio en memoria y la IA simulada. Verifican los criterios de aceptación de HU-06 a HU-23: validación con número de fila, título de máximo 70 caracteres, descripción de al menos 40 palabras, al menos 3 etiquetas, límite del plan, reprocesamiento sin duplicar, contador que no descuenta las fallas, edición reflejada en la descarga, historial, consumo y eliminación de datos. No necesitan Firebase ni clave de Gemini.

## Servicios

El contrato completo está en `API.md`. Todas las rutas, salvo `/api/salud` y `/api/plantilla`, exigen `Authorization: Bearer <token de Firebase>`.

## Diferencias con el diseño del informe (prototipo)

| Informe | Prototipo | Motivo |
| --- | --- | --- |
| Cloud Run | Servidor local con `npm run dev` | Cloud Run requiere el plan Blaze. El código es el mismo y se puede desplegar después. |
| Cloud Tasks | Cola en memoria del proceso (`services/procesamiento.js`) | Misma función (`encolar`). Si el servidor se reinicia, los lotes pendientes se retoman al consultarlos. |
| Firebase Storage | Las filas del archivo se guardan en Firestore y el archivo de salida se genera al descargarlo | Los buckets nuevos de Storage requieren el plan Blaze. Se cumple igual RNF-08 (mismas columnas y orden). |

La retención de 90 días se aplica con una limpieza automática al iniciar el servidor y cada 12 horas.
