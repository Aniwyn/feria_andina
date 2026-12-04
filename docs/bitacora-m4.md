# Bitácora M4 · Calidad antes del deploy

## Tests
- **Regla elegida:** Descuentos y cálculo de total del pedido (`api/src/domain/totales.ts` → `calcularTotalPedido`, integrado en `POST /pedidos`).
- **Casos borde de la IA (✅ validados / ❌ descartados):**
  - ✅ Límite inferior de descuento (`descuento = 0` y sin descuento definido): no altera el subtotal.
  - ✅ Límite superior de descuento (`descuento = 1`, 100 % bonificado): subtotal igual a `0`.
  - ✅ Descuento fuera de rango (`-0.01`, `1.01`, `20`, `NaN`, `Infinity`): lanza `"El descuento debe estar entre 0 y 1"`.
  - ✅ Punto flotante y redondeo a 2 decimales (`19.99 * 3` con `0.15` → `50.97`; `1.005` → `1.01`).
  - ✅ Precio negativo o no finito (`-1`, `-0.01`, `NaN`, `Infinity`): lanza `"Precio inválido"`.
  - ✅ Cantidad `<= 0`, decimal o no finita (`0`, `-1`, `1.5`, `NaN`): lanza `"Cantidad inválida"`.
  - ✅ Pedido vacío (`items = []`): devuelve `0` en dominio y `400` (`"El pedido no tiene productos"`) en `POST /pedidos`.
  - ✅ *(Sumado por el equipo)* Límite `precio = 0`: válido para muestras o productos bonificados.
  - ❌ Cupones promocionales acumulables por código de texto: descartado, no existe en el MVP (`docs/api-pedidos.md`).
  - ❌ Conversión multimoneda USD/EUR a ARS: descartado, Feria Andina opera solo en pesos argentinos (ARS).
  - ❌ IVA diferenciado por provincia y costo de envío: descartado por estar fuera del alcance del MVP.
- **Tests de integración (`api/tests/pedidos.test.ts`):** implementados con Supertest sobre una base de prueba SQLite real en memoria (`node:sqlite`, `api/tests/helpers/sqliteTestDb.ts`), cubriendo caso válido (`201` con persistencia y descuento real de stock), casos inválidos (`400`: sin productos, cantidad negativa, descuento > 1, producto de otra cooperativa), sin stock (`409` sin alterar stock) y cooperativa inexistente (`404`).
- **Qué mostró la cobertura (`npm run test:coverage` con `@vitest/coverage-v8`):**
  - En la primera corrida del Paso 1 (`34/34` tests, **56.15 %** líneas global): `src/domain/totales.ts` y todo el módulo `productos` alcanzaron **100 %**, pero la cobertura reveló que **no estaban probados** `obtenerPedidoPorId` y `cambiarEstadoPedido` en `pedidos.service.ts` (`57.26 %`), sus handlers en `pedidos.controller.ts` (`39.65 %`), `buscarPedidoPorId`/`actualizarEstadoPedido` en `pedidos.repository.ts` (`65 %`), las ramas de cooperativa/producto inactivo, ni los módulos de arranque/infraestructura (`server.ts`, `config/env.ts`, `db/mysql.ts`).
  - Tras sumar los tests de caracterización (`f15800b`) y los de seguridad (`9de94fe`), la suite llegó a **40/40 tests** y la cobertura subió a **71.85 %** líneas global (`pedidos.service.ts` **95.45 %**, `pedidos.repository.ts` **97.5 %**), quedando pendientes solo `server.ts`, `config/env.ts`, `db/mysql.ts`, `parseCooperativaTokens` y las ramas de cooperativa/producto inactivo.

## Refactors
| Smell | Archivo | Commit |
| --- | --- | --- |
| `Long Method` / mezcla de responsabilidades en `crearPedido` (validación de cooperativa, ítems, stock y persistencia en un solo bloque) → extraídos `validarCooperativaActiva` y `validarYPrepararItems` | `api/src/services/pedidos.service.ts` | [`5f64122`](https://github.com/Aniwyn/feria_andina/commit/5f64122) |
| `Conditional Complexity` con flag mutable (`let transicionValida = false` + cadena `if/else if`) y restitución de stock incrustada en `cambiarEstadoPedido` → reemplazado por mapa declarativo `TRANSICIONES_VALIDAS` y extraído `restituirStockPedido` | `api/src/services/pedidos.service.ts` | [`0a2e57a`](https://github.com/Aniwyn/feria_andina/commit/0a2e57a) |

## Code review (PR: [compare M3 `5798c39...0b9a465`](https://github.com/Aniwyn/feria_andina/compare/5798c39...0b9a465))
| Comentario de la IA | Veredicto | Motivo |
| --- | --- | --- |
| `api/src/app.ts`: `cors()` está abierto a cualquier origen (`*`); conviene restringirlo por variable de entorno (`CORS_ORIGIN`) antes de producción. | 🟢 correcto | Reduce superficie de exposición en producción y se alinea con la regla de configurar entorno vía `.env.example` + validación en `env.ts`. |
| `web/src/components/Catalogo/Catalogo.tsx`: usar `items.length === porPagina` deja habilitado el botón «Siguiente» cuando una cooperativa tiene exactamente 20 productos, mostrando una página 2 vacía. | 🟢 correcto | Es un defecto real de UX/paginación; se resuelve devolviendo `tieneMas` (pidiendo `LIMIT 21`) o `total` desde `GET /productos`. |
| `web/src/services/catalogoApi.ts`: reemplazar `fetch` nativo por `axios` para simplificar el manejo de errores HTTP. | 🟡 discutible | Va contra `AGENTS.md` (evitar dependencias nuevas sin necesidad fuerte): `fetch` nativo ya soporta `AbortSignal` y nuestro helper `extraerMensajeError` cubre el contrato `{ error: string }` con cero peso extra. |
| `api/src/db/mysql.ts`: usar `pool.query(sql, [...params])` en vez de `pool.execute()` dejaría el endpoint vulnerable a SQL Injection. | 🔴 incorrecto | En `mysql2`, `pool.query(sql, params)` con placeholders `?` escapa y parametriza todos los valores de forma segura; se eligió deliberadamente frente a `pool.execute` para evitar el error `ER_WRONG_ARGUMENTS` de MySQL 8 en `LIMIT ? OFFSET ?`. |

- **Mi observación:** En `web/src/App.tsx` quedó hardcodeado `COOPERATIVA_POR_DEFECTO = 'coop-quebrada'` sin selector ni parámetro de ruta para cambiar de cooperativa desde la UI; además, `api/src/middlewares/errorHandler.ts` todavía no captura `SyntaxError` de `express.json()` para responder `400` ante JSON mal formado (acordado en `docs/api-pedidos.md`) ni registra el error en logs del servidor antes de responder `500`.

## Seguridad
- **`npm audit` y secretos:**
  - **Secretos e historial de Git:** revisados todos los commits y ramas; **0 archivos `.env`** y **0 credenciales/tokens/secretos** en el historial (solo `.env.example` con placeholders).
  - **`web/` (`npm audit --omit=dev`):** **0 vulnerabilidades** en dependencias de producción (`devDependencies`: 3 alertas en `vitest 3.x` / `tinypool`, solo entorno de tests).
  - **`api/` (`npm audit --omit=dev`):** **1 vulnerabilidad `high` en producción** en `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5`, agotamiento de memoria al validar colecciones sobredimensionadas; mitigada parcialmente acotando `items` con `.max(50)` en `pedidos.schema.ts`, con plan de migración mayor a `zod@4` validando breaking changes) y **7 alertas en `devDependencies`** (`vitest`/`@vitest/coverage-v8` 3.x).
- **Revisión OWASP Top 10:2025:** se auditaron `GET /productos`, `POST /pedidos`, `GET /pedidos/:id` y `PATCH /pedidos/:id/estado` verificando inyección SQL (`A05:2025` — protegida por consultas parametrizadas), configuración (`A02:2025` — `cors()` abierto anotado para hardening), cadena de suministro (`A03:2025` — `zod` en `npm audit`) y **control de acceso (`A01:2025`)**.
- **Vulnerabilidad corregida:** Falta de autenticación y control de propiedad por cooperativa (**IDOR**) en `GET /pedidos/:id` y `PATCH /pedidos/:id/estado`, que permitía a cualquier cliente no autenticado o a otra cooperativa leer o cancelar pedidos ajenos y manipular su stock (**categoría OWASP: `A01:2025 Broken Access Control`**). Corregida en commit [`9de94fe`](https://github.com/Aniwyn/feria_andina/commit/9de94fe) con el middleware `requireCooperativaAuth` (`api/src/middlewares/auth.ts`, comparación de tokens con `crypto.timingSafeEqual` y `COOPERATIVA_TOKENS` por entorno) y validación de propiedad (`pedido.cooperativaId === cooperativaSolicitanteId`) en `PedidosService` (`401` sin autenticación, `403` si el pedido pertenece a otra cooperativa).
- **Test que lo demuestra:** `api/tests/pedidos.seguridad.test.ts` (4 tests). Antes del fix fallaron 3/4 tests (`GET /pedidos/:id` sin token devolvió `200` en vez de `401`; `coop-puna` leyendo y cancelando un pedido de `coop-quebrada` devolvió `200` en vez de `403`). Después del fix pasaron **4/4 tests** en `pedidos.seguridad.test.ts` y **40/40** en toda la suite de `api/`.
