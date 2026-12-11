# Changelog

Todos los cambios relevantes de **Feria Andina** se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado respeta [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

## [1.1.0] - 2026-12-11

### Added
- **Filtro del catálogo por técnica artesanal (HU-6):**
  - Columna `tecnica` en `productos` (`telar | tejido | ceramica | cesteria | alimentos | otros`, default `'otros'`) con índice compuesto en `api/db/schema.sql` y migración idempotente + productos demo variados en `api/src/scripts/seed.ts`.
  - Filtro opcional `?tecnica=` en `GET /productos` validado con Zod (normaliza mayúsculas/espacios y responde `400` ante valores inválidos) usando SQL 100 % parametrizado (`AND tecnica = ?`), y soporte de `tecnica` en `POST /productos` y `PUT /productos/:id`.
  - Estado `tecnica` en `catalogoSlice` (Redux), chips táctiles de filtro en `Catalogo` con estado vacío y botón *«Ver todas las técnicas»*, etiqueta de técnica en `TarjetaProducto` y selector de técnica en `GestionProductos`.
  - Tests nuevos de integración y casos borde en `api/` (50 tests totales) y Testing Library en `web/` (10 tests totales), más contrato actualizado en `docs/openapi.yaml` (`1.1.0`).

## [1.0.0] - 2026-12-04

### Added
- **RF1 · Autenticación y roles (`api/` y `web/`):** endpoints `POST /auth/login`, `GET /auth/me` y `GET /cooperativas`; tabla `usuarios` con contraseñas hasheadas en `scrypt` + tokens Bearer firmados con `HMAC-SHA256` (`AUTH_SECRET`); roles `cooperativa` y `comprador`; pantalla `LoginForm` con accesos rápidos demo.
- **RF2 · ABM de productos con stock:** endpoints `POST /productos`, `PUT /productos/:id` y `DELETE /productos/:id` (baja lógica) con control de propiedad por cooperativa (`403` ante accesos cruzados) y pantalla mobile-first `GestionProductos`.
- **RF3 · Armado y confirmación de pedidos en el front:** `carritoSlice` en Redux Toolkit y componente `CarritoPedido` con selector de cooperativa, tope por stock disponible y manejo de error `409`.
- **RF4 · Gestión de estados de pedidos:** `GET /pedidos` aislado por usuario/cooperativa, flujo `recibido → preparado → entregado` (y `cancelado` con restitución de stock) y vista táctil `GestionPedidos`.
- **RF5 · Panel de ventas:** endpoint `GET /reportes/ventas` con SQL parametrizado agrupado por producto y por mes (excluyendo cancelados y filtrado por cooperativa) y componente responsive `PanelVentas` con filtro mensual y barras proporcionales.
- **Seed y documentación MVP:** script `npm run db:seed` (`api/src/scripts/seed.ts`), OpenAPI 3.1 completo (`docs/openapi.yaml`), `README.md` con guía de recorrido en vivo y sección de próximos pasos, y `docs/bitacora-m6.md`.
- **Tests:** suite integral `api/tests/mvp.test.ts` (43 tests totales en `api/`) y tests con Testing Library para `CarritoPedido` y `PanelVentas` (8 tests totales en `web/`).

### Changed
- El estado inicial de los pedidos pasó de `pendiente` a `recibido` para alinear el flujo con el requerimiento RF4 (`recibido → preparado → entregado`).

## [0.2.0] - 2026-12-04

### Added
- **API de pedidos (`api/`):** endpoints `POST /pedidos`, `GET /pedidos/:id` y `PATCH /pedidos/:id/estado` con reglas de negocio de totales/descuentos (`calcularTotalPedido`), control de stock y tabla de transiciones válidas (`TRANSICIONES_VALIDAS`).
- **Seguridad (`OWASP A01:2025`):** middleware `requireCooperativaAuth` con validación Bearer en tiempo constante (`crypto.timingSafeEqual`), variable `COOPERATIVA_TOKENS` documentada en `api/.env.example` y verificación de propiedad por cooperativa en consulta/cambio de estado de pedidos.
- **Tests y cobertura:** 18 tests unitarios de casos borde de totales, tests de integración de `/pedidos` con Supertest sobre SQLite en memoria (`node:sqlite`), 4 tests de seguridad IDOR/auth y reporte de cobertura con `@vitest/coverage-v8`.
- **Documentación y contrato:** `README.md` verificado en clon limpio y especificación OpenAPI 3.1 en `docs/openapi.yaml`.
- **CI y automatizaciones:** pipeline `.github/workflows/ci.yml` (permisos mínimos `contents: read`, `actions/checkout@v7` y `actions/setup-node@v7`), script `npm run check` en `api/` y `web/`, y skill personalizada `/describir-pr` en `.agents/skills/describir-pr/SKILL.md`.

### Changed
- Refactorizado `PedidosService` extrayendo `validarCooperativaActiva`, `validarYPrepararItems` y `restituirStockPedido`, y reemplazando condicionales con flag mutable por el mapa declarativo `TRANSICIONES_VALIDAS`.
- Actualizado el puerto MySQL por defecto a `3306` en `api/src/config/env.ts` y `api/.env.example`, con soporte opcional para `DB_SSL` y `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` en MySQL 8.

### Fixed
- Corregida vulnerabilidad **IDOR / Broken Access Control** (`OWASP A01:2025`) en `GET /pedidos/:id` y `PATCH /pedidos/:id/estado`.
- Agregado manejo `400` para JSON mal formado y registro de errores inesperados `500` en consola del servidor en `api/src/middlewares/errorHandler.ts`.
- Centralizada la paginación del catálogo 100 % en Redux (`catalogoSlice`) con cancelación por `AbortSignal` y sin `useState` duplicado en `web/src/components/Catalogo/Catalogo.tsx`.

## [0.1.0] - 2026-12-03

### Added
- Estructura inicial del monorepo (`web/`, `api/`), `.gitignore`, `AGENTS.md` y `.github/copilot-instructions.md`.
- Biblioteca inicial de skills v1 en `.agents/skills/` (`nuevo-endpoint`, `debug-error`, `refactor-seguro`) y diseño incremental de la API de pedidos (`docs/api-pedidos.md`).
- Endpoint `GET /productos` en `api/` con Express, TypeScript estricto, Zod, consultas MySQL parametrizadas, paginación de a 20 y tests con Supertest.
- Catálogo en `web/` con React, TypeScript, Redux Toolkit (`catalogoSlice` + `createAsyncThunk`), hooks tipados, `TarjetaProducto` con CSS Modules y tests con Testing Library.
