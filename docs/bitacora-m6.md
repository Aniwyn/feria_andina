# Bitácora M6 · Cierre del MVP de Feria Andina (v1.0.0)

## Resumen del MVP entregado

Se completó el recorrido punta a punta de **Feria Andina** para cooperativas regionales y compradores, cubriendo los 5 requerimientos funcionales y los 5 no funcionales sin agregar dependencias externas nuevas de `npm`:

| Requerimiento | Implementación | Verificación |
| --- | --- | --- |
| **RF1 · Login simple (2 roles)** | `POST /auth/login`, `GET /auth/me`, `GET /cooperativas`; hashing con `node:crypto` (`scrypt`) + tokens Bearer firmados `HMAC-SHA256`; `LoginForm` y `authSlice` en `web/` | Tests en `api/tests/mvp.test.ts` (login válido, `401` credenciales inválidas, `/auth/me`) |
| **RF2 · ABM de productos con stock** | `GET/POST/PUT/DELETE /productos` (baja lógica para preservar historial) + `GestionProductos` mobile-first | Tests en `api/tests/productos.test.ts` y `api/tests/mvp.test.ts` (incluyendo `403` por rol y por IDOR entre cooperativas) |
| **RF3 · Armar y confirmar pedido** | `POST /pedidos` con validación de stock (`409`) y `carritoSlice` + `CarritoPedido` en `web/` con selector de cooperativa | Tests en `api/tests/pedidos.test.ts`, `api/tests/mvp.test.ts` y `web/src/components/CarritoPedido/CarritoPedido.test.tsx` |
| **RF4 · Estados `recibido → preparado → entregado`** | `GET /pedidos` filtrado por dueño, `PATCH /pedidos/:id/estado` con tabla `TRANSICIONES_VALIDAS` (más `cancelado` con restitución de stock) y vista `GestionPedidos` | Tests en `api/tests/pedidos.test.ts`, `api/tests/pedidos.seguridad.test.ts` y `api/tests/mvp.test.ts` |
| **RF5 · Panel de ventas por producto y por mes** | `GET /reportes/ventas` con SQL parametrizado (`SUBSTR(p.creado_en, 1, 7)`, compatible con MySQL 8 y SQLite, excluyendo cancelados y filtrado por cooperativa) + `PanelVentas` responsive | Tests en `api/tests/mvp.test.ts` (aislamiento entre cooperativas, filtro de mes, `400`/`403`) y `web/src/components/PanelVentas/PanelVentas.test.tsx` |

## Cómo se usó la IA a lo largo del proyecto y qué impacto tuvo

1. **Reglas y contexto compartido (M1–M2):** definir `AGENTS.md`, `.github/copilot-instructions.md` y la biblioteca de skills en `.agents/skills/` (`nuevo-endpoint`, `debug-error`, `refactor-seguro`, `describir-pr`) permitió mantener consistencia de TypeScript estricto (cero `any`), separación por capas y formato de error `{ error: string }` en todos los módulos sin repetir instrucciones en cada prompt.
2. **Diseño incremental antes del código (M2):** encadenar 4 prompts revisados paso a paso (`docs/api-pedidos.md`) evitó retrabajos al implementar el backend en M4 y M6; las decisiones de dominio (una cooperativa por pedido, snapshot de precios, baja lógica de productos) las tomó el equipo y guiaron el resto del desarrollo.
3. **Revisión crítica y seguridad (M3–M4):** la IA aceleró la implementación inicial, pero la revisión humana detectó problemas reales que no debían llegar a `main`: cambio del motor SQL propuesto a MySQL real, eliminación de `useState` duplicado + cancelación con `AbortSignal` en `Catalogo.tsx`, corrección de vulnerabilidad **OWASP A01:2025 (IDOR)** con tests rojo → verde y detección de falsos positivos en code review (`pool.query` parametrizado en `mysql2`).
4. **Automatización y verificación continua (M5–M6):** la combinación de scripts determinísticos (`npm run check`, `npm run db:seed`), CI en GitHub Actions (`.github/workflows/ci.yml` con permisos mínimos `contents: read` y acciones verificadas en `v7`) y pruebas en clon limpio garantizó que el MVP completo se compile, lintee y pruebe automáticamente en cada cambio.
5. **Decisiones de producto e ingeniería en el cierre (M6):**
   - **Cero dependencias extra:** se implementó hashing `scrypt` y tokens firmados `HMAC-SHA256` con `node:crypto` nativo de Node 22 en lugar de instalar librerías adicionales, reduciendo superficie de vulnerabilidades (`npm audit`).
   - **Consultas SQL portables y parametrizadas:** `GET /reportes/ventas` usa `SUBSTR(p.creado_en, 1, 7)` y placeholders `?`, funcionando igual sobre MySQL 8 en local y sobre `node:sqlite` en memoria en los tests de integración.
   - **Diseño mobile-first:** controles táctiles de altura mínima `40–48px`, navegación por pestañas adaptada a pantallas angostas y barras proporcionales en CSS puro para que las cooperativas operen desde el celular en la feria.
   - **Alcance acotado:** pagos en línea, envíos con seguimiento, notificaciones y app nativa quedaron documentados explícitamente como *Próximos pasos* en `README.md`.

## Verificación final del MVP

- **Backend (`api/`):** `npm run check` (`tsc --noEmit` + `eslint .` + **43/43 tests** en 5 suites) y `npm run build` en verde.
- **Frontend (`web/`):** `npm run check` (`tsc -b` + `eslint .` + **8/8 tests** en 4 suites) y `npm run build` en verde.
- **Tipado estricto:** **0 usos de `any`** en `api/src`, `api/tests` y `web/src`.
- **Seguridad y privacidad:** consultas 100 % parametrizadas, aislamiento por cooperativa en ABM de productos, pedidos y reportes de ventas, y **0 archivos `.env` ni secretos** en el repositorio.
- **README en carpeta limpia:** verificado en clon limpio ejecutando `npm ci`, `npm run check` y `npm run build` en `api/` y `web/`.
