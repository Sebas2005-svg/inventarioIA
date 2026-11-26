# InventarioIA · Frontend

Frontend de InventarioIA (Proyecto de Integración TIHI63, INACAP), construido con **React + Vite** según la arquitectura del Informe de Desarrollo. Se despliega en **Firebase Hosting**.

## Ejecutarlo

Requisitos: Node.js LTS 20 o superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/ para producción
```

En Windows PowerShell, si aparece el error de ejecución de scripts, usa `npm.cmd install` y `npm.cmd run dev`.

## Modo demostración y modo real

La aplicación funciona **sin Firebase y sin backend**. Si no existe el archivo `.env`, entra en **modo demostración**:

| Parte | Modo demostración (sin `.env`) | Modo real |
| --- | --- | --- |
| Cuentas | Se guardan en el navegador; la contraseña se guarda como hash SHA-256 | Firebase Authentication |
| Cargas y fichas | API simulada en el navegador (`src/services/demo/mockApi.js`) | Backend Node.js + Express (`VITE_API_URL`) |
| Generación con IA | Textos de plantilla que cumplen los criterios de aceptación | Gemini (desde el backend) |

Para conectar los servicios reales:

1. Copia `.env.example` como `.env`.
2. Completa las variables `VITE_FIREBASE_*`. Los valores están en la consola de Firebase: Configuración del proyecto → Tus apps → Web.
3. Cuando exista el backend, completa `VITE_API_URL`.
4. Reinicia `npm run dev`.

Las dos partes son independientes: se puede activar Firebase primero y seguir con la API simulada.

## Pantallas y requerimientos

| Ruta | Pantalla | Historias de usuario |
| --- | --- | --- |
| `/` | Inicio (landing) | — |
| `/registro` | Registro | HU-01, RNF-06 (consentimiento) |
| `/login` | Inicio de sesión | HU-02 |
| `/recuperar` | Recuperar contraseña | HU-04 |
| `/app` | Panel | HU-20 |
| `/app/cargar` | Cargar productos | HU-05, HU-06, HU-07 |
| `/app/lotes/:id` | Detalle del lote | HU-07 a HU-13, HU-16, HU-17, HU-22, HU-24 |
| `/app/historial` | Historial | HU-18, HU-24 |
| `/app/plan` | Mi plan | HU-21 |
| `/app/ficha` | Ficha individual | HU-14, HU-15, HU-17 |
| `/app/productos` | Mis fichas (historial de productos) | HU-19, HU-16 |
| `/app/cuenta` | Mi cuenta: cambio de contraseña y eliminación de la cuenta | RNF-06 |
| `/app/admin` | Administración (solo cuentas de `VITE_ADMIN_EMAILS`) | HU-23 |
| `/privacidad` | Política de privacidad | RNF-06 |
| `/terminos` | Términos de uso | — |

Todas las rutas `/app/*` exigen una sesión iniciada (HU-03). Cerrar sesión desde el menú redirige al inicio de sesión.

## Panel de administración en modo demostración

Registra una cuenta con el correo `admin@inventarioia.cl`, o con cualquier correo que agregues a `VITE_ADMIN_EMAILS` en `.env`. En el menú aparecerá **Administración**, con el consumo de todas las cuentas creadas en ese navegador. Una cuenta normal que entra a `/app/admin` ve el mensaje de acceso denegado.

## Estructura

```
src/
├── config.js                 # Variables de entorno, límites y columnas de la plantilla
├── services/
│   ├── auth.js               # Autenticación: Firebase o modo demostración
│   ├── api.js                # Cliente REST del backend o API simulada
│   ├── firebase.js           # Inicialización de Firebase
│   └── demo/                 # Implementación del modo demostración
├── lib/                      # Lectura de Excel/CSV, validación, formatos y generador demo
├── context/                  # Sesión (AuthContext) y uso del plan (UsoContext)
├── hooks/                    # useLotes (con actualización automática)
├── components/
│   ├── ui/                   # Button, Field, Alert, Badge, Modal, ProgressBar, Spinner, Icon, Logo
│   ├── app/                  # AppLayout, TablaLotes, FichaCard
│   ├── auth/                 # AuthLayout
│   ├── layout/               # Navbar, Footer
│   └── routing/              # RutaPrivada y RutaPublica
└── pages/
    ├── Landing/              # Página de inicio
    ├── auth/                 # Login, Registro, Recuperar
    └── app/                  # Panel, CargarProductos, DetalleLote, Historial, MiPlan,
                              # FichaIndividual, Productos, MiCuenta, Admin
docs/API.md                   # Contrato que debe cumplir el backend
```

## Notas

- Precios y límites de los planes: `src/data/landing.js`.
- `contacto@inventarioia.cl` es un correo de ejemplo; reemplázalo por el correo real del equipo.
- La biblioteca `xlsx` (SheetJS) se instala desde su CDN oficial (`cdn.sheetjs.com`), como recomienda su documentación.
- `firebase.json` incluye la regla de reescritura para que las rutas funcionen en Firebase Hosting.
