# API

## Status

Aprobado por el usuario el 2026-11-24, tras la sesión de grilling del mismo día. Hecho el 2026-11-24: `POST /sessions`, `GET /sessions/:id` y `PATCH /sessions/:id` con el control de `version` (409), el bloqueo (423) y los errores 400, 404, 422 y 429. El 2026-12-04 se sumó `setPageTemplate`. Del `PATCH` solo existen `setPageMarginsMode` y `setPageTemplate`; faltan las demás, las Photos, el pago y el segundo plano. Los campos de cada operación siguen los nombres de database.md (`pageNumber`, `marginsMode`, `templateId`, `slotIndex`, `photoId`). El pago queda en standby: este spec solo fija sus interfaces.

## Goal

El frontend guarda y recupera una Session por HTTP. El esquema está en [database.md](database.md). La estructura del código está en [api/ARCHITECTURE.md](../api/ARCHITECTURE.md). Este spec define las rutas, las operaciones de edición y los errores.

## Out of scope

- El proveedor de pago y su flujo (webhook, redirección). Sin decidir. El spec fija solo la interfaz `application/interfaces/payment-provider.ts` y la Action `confirmPayment`, que ejecuta la transacción de database.md (Payment).
- El backoffice (ver [ideas.md](ideas.md), Operations).

## Catálogos

Decidido el 2026-12-04:

- **Templates**: viven en el código, en el frontend y en la API, sin tabla ni endpoint. Un Template nuevo se añade desde el código en los dos lados; el backoffice no los crea. La API recibe el `templateId` y rechaza con 422 el que no conoce. Los nombres visibles siguen en el frontend.
- **Illustrations, Color schemes y Typefaces**: sin decidir.

## Rutas

| Ruta | Qué hace |
| --- | --- |
| `GET /products` | Ya existe. |
| `POST /sessions` | Crea la Session. Cuerpo: `{ productId }`. Devuelve la Session entera. |
| `GET /sessions/:id` | Devuelve la Session entera. |
| `PATCH /sessions/:id` | Aplica operaciones de edición. Cuerpo: `{ version, ops }`. Devuelve la Session entera. |
| `POST /sessions/:id/photos` | Sube una Photo. No comprueba `version`. Devuelve la Photo. |
| `DELETE /sessions/:id/photos/:photoId` | Borra la Photo para siempre. |
| `GET /sessions/:id/photos/:photoId/light` | Devuelve la copia ligera. |

### Crear la Session

- El frontend llama a `POST /sessions` cuando el usuario entra al Worksheet con una URL sin id. Luego pone el id en la URL y en el local storage.
- El backend genera el id (database.md, Session) y crea la Session como dice database.md (Rules for the backend).
- Límite: 20 Sessions nuevas por hora por IP, con un contador en memoria. Con un proxy, la API necesita `trust proxy` para ver la IP real.

### Session no encontrada

`GET` y `PATCH` devuelven 404 si la Session no existe o expiró. La respuesta es la misma en los dos casos, para no revelar que un id adivinado existió. El frontend lleva al usuario a la Home con un aviso y borra el id del local storage.

## Edición

Un `PATCH` lleva una lista de operaciones. El backend las aplica todas o ninguna, en una transacción, y suma 1 a `version` (database.md, Version). Cada operación llama a un método del aggregate `Session`.

| Operación (`ops[].type`) | Qué hace |
| --- | --- |
| `setPageTemplate` | Cambia el Template de una Page. Limpia la colocación de las Photos cuyo Slot ya no existe. |
| `setPageMarginsMode` | `framed` o `full-bleed`. |
| `placePhoto` | Coloca una Photo en un Slot. Si el Slot tenía otra Photo, esa pasa al Asset panel. |
| `swapPhotos` | Intercambia dos Photos colocadas. |
| `unplacePhoto` | Saca una Photo de su Slot. Vuelve al Asset panel. |
| `adjustPhoto` | Cambia el Position y el Zoom de una Photo. |
| `setColorScheme` | Cambia el Color scheme de la Cover. |
| `editCoverText` | Edita el Title o la Date line. |
| `addIllustration`, `updateIllustration`, `removeIllustration` | Gestionan las Illustrations de la Cover. |

La respuesta es la Session entera ya actualizada, porque una operación puede cambiar más de lo que pidió (la limpieza de `setPageTemplate`). Las reglas viven en el dominio y el frontend no las repite.

### Cola del frontend

- El guardado es automático, con debounce.
- El frontend manda un `PATCH` cada vez. Las ediciones nuevas esperan en una cola mientras una petición está en vuelo. Cada petición usa la `version` de la respuesta anterior.
- Con cada respuesta, el frontend toma la `version` y reemplaza su estado solo cuando la cola está vacía. La última respuesta incluye todas las ediciones anteriores.

### Conflicto de `version`

Con un 409, el frontend vuelve a leer la Session con `GET`, reemplaza su estado, descarta las ediciones pendientes y avisa al usuario.

## Photos

### Subida

- Una petición por Photo, multipart.
- El frontend sube hasta 3 a la vez. Si una falla, las demás siguen.
- El frontend muestra una alerta con el nombre del archivo que falló. Conoce el nombre porque es el archivo que subía.
- El backend lee `width` y `height` con ImageMagick al guardar.
- La respuesta es la Photo: `id`, `name`, `width`, `height`, `url`.

### Límites

Además de los límites de la Session de database.md (150 Photos, 1 GB):

- Formatos: JPEG y PNG (`.jpg`, `.jpeg` y `.png`). El backend decide por el contenido, no por la extensión.
- Tamaño: 25 MB como máximo por archivo.

Son números de partida. Ajústalos cuando Grafana muestre el tamaño de las Photos reales.

### Copia ligera

- La `url` de cada Photo apunta a `/sessions/:id/photos/:photoId/light`.
- El backend genera la copia en la primera petición, con ImageMagick: 1600 px de lado largo, JPEG calidad 80. La guarda en la carpeta de caché de database.md (Files).
- La respuesta lleva `Cache-Control: immutable`, porque una Photo no cambia nunca.
- El id de la Session va en la URL: nadie puede pedir una Photo sin conocerlo.
- La Resolution se calcula con `width` y `height` del original, no con la copia.

## Errores

El cuerpo lleva un `code` estable. El frontend trata igual el mismo estado en la subida y en el `PATCH`.

| Estado | `code` | Cuándo |
| --- | --- | --- |
| 400 | `invalid_request` | El cuerpo no tiene la forma esperada. |
| 404 | `session_not_found` | La Session no existe o expiró. |
| 409 | `version_conflict` | La `version` ya no coincide (PATCH). |
| 409 | `session_limit` | La subida pasa el límite de Photos o de bytes. |
| 413 | `file_too_large` | La Photo pasa los 25 MB. |
| 415 | `unsupported_format` | La Photo no es JPEG ni PNG. |
| 422 | `invalid_operation` | Una operación rompe una regla: Slot fuera de rango, Photo o Page inexistente. Lleva el índice de la operación. |
| 423 | `session_locked` | La Session está `locked`. |
| 429 | `rate_limited` | Una IP pasa el límite de Sessions nuevas por hora (`POST /sessions`). |

## Segundo plano

- **Print PDF**: tras el pago, la API lo construye en el mismo proceso y escribe `print_pdf_path` en la Order. Al arrancar, la API rehace el de cada Order con `print_pdf_path` nulo.
- **Purga**: un temporizador diario dentro de la API borra las Sessions con `expires_at` pasado y luego sus archivos. También borra los archivos sin fila en `photo`. Si un borrado falla, el ciclo siguiente lo reintenta.

## Plan de implementación

Cada paso se escribe con TDD en los tres seams confirmados: dominio (`Session`), Action con Postgres y HTTP. Un paso termina con sus tests en verde, `bun run type-check` y `biome check`.

1. Hecho: `POST /sessions`, `GET /sessions/:id` y `PATCH` con `setPageMarginsMode`, control de `version` (409), bloqueo (423) y errores 400, 404, 422 y 429.
2. En cuatro incrementos, cada uno de punta a punta:
   - 2a y 2b. Hecho el 2026-12-04: `setPageTemplate`, validado contra los Templates del código de la API (sin limpieza de Photos hasta el paso 4).
   - 2c. `setColorScheme` y `editCoverText`.
   - 2d. Illustrations: las tres operaciones. `cover_illustration.id` entra al dominio, porque `updateIllustration` y `removeIllustration` lo necesitan.

   Cada operación suma su `case` a `operation.ts`, a `operation-schema.ts` y a `save()` del repositorio, que hoy solo guarda las Pages.
3. Photos: migración `photo`, subida multipart con los límites (150, 1 GB, 25 MB, JPEG y PNG por contenido), `DELETE`, copia ligera con ImageMagick y `Cache-Control: immutable`. Errores 409 `session_limit`, 413 y 415. La subida no comprueba `version`.
4. Operaciones de Photo: `placePhoto`, `swapPhotos`, `unplacePhoto`, `adjustPhoto`, y la limpieza de `setPageTemplate`.
5. Segundo plano: purga diaria de Sessions expiradas y de archivos huérfanos; `last_seen_at` (una escritura por hora como máximo).
6. Frontend: leer y guardar la Session. `createCover` hidrata desde la Session, el frontend muestra su traducción mientras `edited` sea `false`, y la cola de `PATCH` sigue la sección Cola del frontend.
7. Pago: standby hasta elegir proveedor.

Decisiones pendientes: `trust proxy` (necesario tras un proxy para el límite por IP).

## Preguntas abiertas

- 2d: dónde vive el catálogo de Illustrations.
- 2c: forma de `editCoverText` y quién marca `edited`; cómo borrar el Title o la Date line (el frontend lo permite y no hay operación); validación de Color schemes y Typefaces.
- 2c y 2d: qué límites de geometría y estilo valida el dominio.
- 2d: quién elige el id de una Illustration nueva (una operación en cola puede necesitarlo antes de la respuesta) y quién asigna `layer`.

## Terms

Session, Order, Print PDF, Photo, Page, Slot, Template, Margins mode, Position, Zoom, Cover, Color scheme, Title, Date line, Illustration, Resolution y Asset panel están en `GLOSSARY.md`. Action e interfaces están en [api/ARCHITECTURE.md](../api/ARCHITECTURE.md).
