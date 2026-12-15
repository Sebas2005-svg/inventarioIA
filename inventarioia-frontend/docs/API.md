# Contrato de la API (frontend ↔ backend)

Este documento describe lo que el frontend espera del backend Node.js + Express (Tabla 33 del Informe de Desarrollo). La API simulada del modo demostración (`src/services/demo/mockApi.js`) implementa exactamente este contrato, así que sirve como referencia ejecutable.

- **Base:** el valor de `VITE_API_URL`, por ejemplo `http://localhost:8080/api`.
- **Autenticación:** todas las rutas, salvo `GET /plantilla`, reciben `Authorization: Bearer <ID token de Firebase>`. El backend lo verifica con `firebase-admin`.
- **Errores:** responder con un código HTTP y un JSON `{ "mensaje": "texto para el usuario" }`. El frontend muestra `mensaje` tal cual.
- **Límite del plan (HU-22):** responder `402` con `{ "mensaje", "disponibles", "requeridas" }`.

## Objetos

### Lote

```json
{
  "id": "l_123",
  "nombreArchivo": "catalogo.xlsx",
  "creado": 1762264800000,
  "estado": "validado | en_cola | procesando | completado | con_errores",
  "totalFilas": 20,
  "validacion": {
    "total": 20,
    "filasValidas": [2, 3, 4],
    "filasConError": [{ "numero": 21, "motivo": "Falta nombre_producto" }]
  },
  "filasSinProcesar": [],
  "progreso": 65,
  "completadas": 17,
  "conError": 1,
  "inicio": 1762264801000,
  "fin": 1762264810000,
  "duracionMs": 9000,
  "expirado": false,
  "fichas": [ /* solo en GET /lotes/:id */ ]
}
```

- Las fechas van en milisegundos desde 1970 (`Date.now()`).
- `numero` es el número de fila tal como lo ve el usuario en Excel: el encabezado es la fila 1.
- `duracionMs` es el tiempo total de generación, incluidos los reprocesos (evidencia de RNF-02).

### Ficha

```json
{
  "id": "f_1",
  "numero": 2,
  "nombre": "Polerón oversize algodón",
  "estado": "sin_procesar | pendiente | completada | error",
  "titulo_seo": "≤ 70 caracteres",
  "descripcion": "≥ 40 palabras",
  "etiquetas": ["etiqueta 1", "etiqueta 2", "etiqueta 3"],
  "error": null,
  "editada": false
}
```

### Uso

```json
{ "plan": "gratuito", "nombrePlan": "Gratuito", "limite": 30, "usadas": 18, "disponibles": 12, "mes": "2026-11" }
```

`usadas` cuenta las fichas completadas en el mes más las que están en proceso. Las fichas con error no se cuentan (HU-20).

## Servicios

| Método y ruta | Cuerpo | Respuesta | HU |
| --- | --- | --- | --- |
| `GET /plantilla` | — | Archivo .xlsx (`Content-Disposition: attachment; filename="..."`) | HU-05 |
| `POST /lotes` | `multipart/form-data`, campo `archivo` | `201` y el lote en estado `validado`, o `400` / `413` / `422` con el motivo | HU-06, HU-07 |
| `POST /lotes/:id/procesar` | `{}` o `{ "cantidad": 12 }` | Lote en `en_cola`. Sin `cantidad` y sin filas suficientes → `402` | HU-08, HU-22 |
| `GET /lotes/:id` | — | Lote con `fichas` (el frontend lo consulta cada 2 s mientras está en proceso) | HU-08 |
| `POST /lotes/:id/reprocesar` | — | Lote en `en_cola`, procesando solo las fichas con `error` | HU-13 |
| `GET /lotes/:id/resultado?formato=xlsx\|csv` | — | Archivo con las columnas originales más `titulo_seo`, `descripcion` y `etiquetas`. Si pasaron más de 90 días → `410` | HU-12, HU-24 |
| `GET /lotes` | — | Lista de lotes **sin** `fichas`, más recientes primero, últimos 90 días | HU-18 |
| `PATCH /lotes/:loteId/fichas/:fichaId` | `{ "titulo_seo", "descripcion", "etiquetas": [] }` | Ficha actualizada con `editada: true` | HU-16 |
| `PATCH /fichas/:id` | Igual que la anterior | Ficha individual actualizada | HU-16 |
| `GET /uso` | — | Uso | HU-20 |
| `POST /planes/cambiar` | `{ "plan": "emprende" }` | Uso con el nuevo límite (cobro simulado en el prototipo) | HU-21 |
| `POST /fichas` | Datos de un producto (mismas claves que la plantilla) | Ficha individual completada. Sin filas disponibles → `402` | HU-14 |
| `GET /productos?q=texto` | — | Fichas completadas de los últimos 90 días (de lotes e individuales), más recientes primero. Cada una incluye `origen` (`lote` o `individual`), `terminada` y, si viene de un lote, `loteId`, `nombreArchivo` y `numero` | HU-19 |
| `DELETE /cuenta` | — | `204`. Borra los archivos, lotes y fichas del usuario; después el frontend elimina la cuenta en Firebase | RNF-06 |
| `GET /admin/consumo` | — | Consumo del mes por usuario (ver abajo). Si el token no tiene el claim `admin` → `403` | HU-23 |

## Validación del archivo

- Extensiones `.xlsx` o `.csv`; máximo 5 MB y 200 productos.
- Columnas obligatorias: `nombre_producto`, `categoria_rubro`, `caracteristicas`. Se comparan normalizadas: sin tildes, en minúsculas y con espacios convertidos a `_`.
- Una fila con alguna columna obligatoria vacía va a `filasConError` con el motivo `Falta <columnas>`.
- Al generar el archivo de salida, todo texto que empiece con `=`, `+`, `-` o `@` debe anteponerse con `'`, para evitar la inyección de fórmulas.

## Consumo para administración (HU-23)

```json
{
  "mes": "2026-11",
  "cuotaDiaria": 1000,
  "total": { "solicitudesMes": 120, "solicitudesHoy": 35, "filasMes": 110, "porcentajeCuotaDiaria": 3.5 },
  "usuarios": [
    {
      "uid": "abc",
      "negocio": "Tienda Camila",
      "email": "camila@tienda.cl",
      "plan": "Emprende",
      "limite": 300,
      "solicitudesMes": 40,
      "solicitudesHoy": 12,
      "filasMes": 38,
      "porcentajeCuotaDiaria": 1.2
    }
  ]
}
```

- Cada llamada a Gemini cuenta como una solicitud, y los reprocesos también.
- El permiso de administrador se asigna en el backend con `admin.auth().setCustomUserClaims(uid, { admin: true })`.

## Panel de administración

Todas las rutas `/admin/*` exigen una cuenta de administración (correo en `ADMIN_EMAILS` o custom claim `admin`); si no, `403`. Las cuentas de administración no se listan como clientes ni se pueden modificar desde el panel. Cada acción que cambia datos queda en la colección `auditoria`.

| Método y ruta | Cuerpo | Respuesta |
| --- | --- | --- |
| `GET /admin/consumo` | — | Consumo de IA del mes por usuario (HU-23) |
| `GET /admin/usuarios` | — | Clientes con plan, uso del mes, cargas, registro, último acceso y estado |
| `PATCH /admin/usuarios/:uid` | `{ "plan"?: "gratuito\|emprende\|pro", "suspendido"?: true\|false }` | Cliente actualizado. Suspender deshabilita la cuenta en Firebase Authentication y cierra sus sesiones |
| `POST /admin/usuarios/:uid/reiniciar-uso` | — | Cliente con el contador de filas del mes en 0 |
| `GET /admin/metricas` | — | Ingresos estimados por plan, clientes, fichas y errores por día, tasa de error, tiempo promedio por producto y clientes sobre el 80 % del plan |
| `GET /admin/lotes-con-error` | — | Lotes con filas en error de todos los clientes (últimos 90 días), con los motivos |
| `POST /admin/lotes/:uid/:loteId/reprocesar` | — | Reprocesa las filas con error en nombre del cliente |
| `GET /admin/estado` | — | Estado de la base de datos, modelo de IA, cola de procesamiento, cuota diaria y servidor |
| `GET /admin/exportar?formato=xlsx\|csv` | — | Archivo con el consumo del mes por cliente (y hoja de resumen en .xlsx) |
| `GET /admin/auditoria` | — | Últimas 100 acciones del administrador |

Una cuenta suspendida recibe `403` con el mensaje "Tu cuenta está suspendida…" en cualquier ruta.
