# Plan de trabajo · Feria Andina

## Equipo y roles
> Proyecto desarrollado de forma individual cubriendo todos los roles de **Cardón Software** con responsabilidades explícitas por etapa.

| Persona | Rol(es) | Herramienta de IA principal |
| --- | --- | --- |
| Alexis (`@Aniwyn`) | Tech lead, Back, Front, QA, DevOps y Bitácora | Antigravity *(comparado con Claude Code en M1)* |

---

## Historias de usuario (RF1 a RF5)

### HU-1 · Login simple con dos roles (`RF1`) — Estimación: `M`
> **Como** integrante de una cooperativa o comprador, **quiero** iniciar sesión con mi email y contraseña, **para** acceder solo a las funciones que corresponden a mi rol.

**Criterios de aceptación verificables:**
- `POST /auth/login` con credenciales válidas responde `200` con `{ token, usuario: { id, email, nombre, rol, cooperativaId } }`; con contraseña inválida responde `401` con `{ error: "Credenciales inválidas" }`.
- `GET /auth/me` con token Bearer válido responde `200` con el usuario autenticado; sin token o con token alterado responde `401`.
- Las rutas exclusivas de cooperativa (`POST/PUT/DELETE /productos`, `PATCH /pedidos/:id/estado`, `GET /reportes/ventas`) responden `403` si el usuario autenticado tiene rol `comprador`.

### HU-2 · ABM de productos con stock (`RF2`) — Estimación: `M`
> **Como** cooperativa, **quiero** publicar, actualizar precio/stock y dar de baja mis productos, **para** mantener el catálogo al día sin perder el historial de ventas.

**Criterios de aceptación verificables:**
- `GET /productos?cooperativaId=...&pagina=...` devuelve `200` con los productos activos paginados de a 20 y solo las columnas usadas por el front (`id`, `nombre`, `precio`, `stock`); sin `cooperativaId` o con `pagina < 1` responde `400` con `{ error }`.
- `POST /productos`, `PUT /productos/:id` y `DELETE /productos/:id` (baja lógica `activo = 0`) funcionan únicamente para la cooperativa dueña; si otra cooperativa intenta modificar o eliminar un producto ajeno, responde `403`.
- En el front (`TarjetaProducto`), cuando `stock === 0` se muestra el texto exacto `"Sin stock"` y no se permite agregar al pedido.

### HU-3 · Armado y confirmación de pedidos (`RF3`) — Estimación: `L`
> **Como** comprador, **quiero** elegir una cooperativa, armar un pedido con cantidades dentro del stock y confirmarlo, **para** reservar los productos sin errores de inventario.

**Criterios de aceptación verificables:**
- `POST /pedidos` con datos válidos y stock suficiente responde `201` con el pedido en estado `recibido`, `total` redondeado a 2 decimales y descuenta el stock real en la base.
- Si la cantidad pedida supera el stock disponible, responde `409` con `{ error }` y deja el stock intacto; si `items` está vacío, hay `productoId` duplicado, cantidad `<= 0` o descuento fuera de `[0, 1]`, responde `400`.
- En el front (`CarritoPedido`), el control de cantidad impide superar `stockDisponible` y muestra la confirmación con código de pedido o la alerta de error `409`.

### HU-4 · Cambio de estado del pedido (`RF4`) — Estimación: `M`
> **Como** cooperativa, **quiero** ver los pedidos recibidos de mi cooperativa y avanzar su estado (`recibido → preparado → entregado`), **para** llevar control de la entrega sin depender de cuadernos ni mensajes.

**Criterios de aceptación verificables:**
- `PATCH /pedidos/:id/estado` solo permite transiciones válidas (`recibido → preparado → entregado`, más `cancelado` desde `recibido`/`preparado` restituyendo stock); una transición inválida responde `409`.
- `GET /pedidos`, `GET /pedidos/:id` y `PATCH /pedidos/:id/estado` aíslan estrictamente por cooperativa: acceder o modificar un pedido de otra cooperativa responde `403`, y un pedido inexistente responde `404`.
- Cada cambio de estado actualiza `actualizadoEn` con marca de fecha y hora ISO 8601.

### HU-5 · Panel de ventas por producto y por mes (`RF5`) — Estimación: `M`
> **Como** cooperativa, **quiero** consultar un panel con mis ventas agrupadas por producto y por mes, **para** saber qué se vendió más y planificar la producción de la próxima feria.

**Criterios de aceptación verificables:**
- `GET /reportes/ventas` (con filtro opcional `?mes=YYYY-MM`) responde `200` con `resumen`, `porProducto` (ordenado de mayor a menor venta) y `porMes`, excluyendo pedidos en estado `cancelado` y filtrando únicamente por la cooperativa autenticada.
- Si `mes` no cumple `YYYY-MM`, responde `400`; si lo consulta un `comprador`, responde `403`.
- La pantalla `PanelVentas` renderiza KPIs, desglose por producto y tabla mensual adaptada a pantalla de celular.

### HU-6 · Filtrar catálogo por técnica artesanal — Estimación: `M`
> **Como** compradora, **quiero** filtrar el catálogo por técnica, **para** encontrar rápido lo que busco.

**Criterios de aceptación verificables:**
- `GET /productos?cooperativaId=...&tecnica=...` acepta únicamente valores del enum `telar | tejido | ceramica | cesteria | alimentos | otros` (normalizando espacios y mayúsculas), usa consulta SQL parametrizada `AND tecnica = ?` y responde `400` con `{ error: "Técnica inválida" }` ante valores inválidos o vacíos.
- `POST /productos` (default `'otros'`) y `PUT /productos/:id` permiten asignar y editar la técnica de cada producto de la cooperativa.
- En el front (`Catalogo`), los chips de técnica actualizan el estado en Redux (`catalogoSlice`), resetean la paginación a la página 1, muestran estado vacío claro con botón para limpiar el filtro y muestran la etiqueta de técnica en `TarjetaProducto`.

---

## Backlog priorizado
| # | Historia (issue / entrega) | Estimación | Responsable | Sprint | Estado |
| --- | --- | --- | --- | --- | --- |
| 1 | Base del repo, `AGENTS.md`, skills y contrato inicial (`M1–M2`) | S | Alexis (`@Aniwyn`) | Sprint 1 | Hecho |
| 2 | HU-2 (parte 1): Catálogo `GET /productos` + `Catalogo`/`TarjetaProducto` (`M3`) | M | Alexis (`@Aniwyn`) | Sprint 1 | Hecho |
| 3 | HU-3 (parte 1) + HU-4 (seguridad): `POST /pedidos`, casos borde, refactors y fix IDOR (`M4`) | L | Alexis (`@Aniwyn`) | Sprint 1 | Hecho |
| 4 | CI en GitHub Actions, `README.md`, `docs/openapi.yaml`, `CHANGELOG.md` y `/describir-pr` ([PR #1](https://github.com/Aniwyn/feria_andina/pull/1)) | M | Alexis (`@Aniwyn`) | Sprint 2 | Hecho |
| 5 | HU-1 + HU-2 (ABM completo): Login 2 roles, `/cooperativas` y `POST/PUT/DELETE /productos` | M | Alexis (`@Aniwyn`) | Sprint 2 | Hecho |
| 6 | HU-3 + HU-4 + HU-5: Carrito mobile-first, flujo `recibido → preparado → entregado` y Panel de Ventas (`v1.0.0`) | L | Alexis (`@Aniwyn`) | Sprint 2 | Hecho |
| 7 | HU-6: Filtrar catálogo por técnica artesanal (`GET /productos?tecnica=`, ABM y chips en `Catalogo` · `v1.1.0`) | M | Alexis (`@Aniwyn`) | Sprint 3 | En revisión |

*(Nota: si se vincula un tablero en GitHub Projects del repositorio `Aniwyn/feria_andina`, crear 1 issue por cada historia HU-1 a HU-5 con campo Estimación `S/M/L` y workflow automático `Item closed → Hecho`.)*

---

## Sprints
- **Sprint 1 (03/12/2026 – 04/12/2026 mañana):** preparación del repositorio (`AGENTS.md`, `.github/copilot-instructions.md`, skills en `.agents/skills/`), diseño incremental en `docs/api-pedidos.md`, catálogo `GET /productos` + Redux/CSS Modules, reglas de totales con casos borde, `POST /pedidos` con Supertest/SQLite, refactors y corrección de control de acceso (`OWASP A01:2025`).
- **Sprint 2 (04/12/2026 tarde):** CI automatizado en GitHub Actions ([PR #1](https://github.com/Aniwyn/feria_andina/pull/1)), `README.md` verificado en clon limpio, `docs/openapi.yaml`, `CHANGELOG.md`, implementación completa de RF1–RF5 (`v1.0.0`) con UI mobile-first, `npm run db:seed`, tests E2E de integración (51 tests totales) y cierre documental (`plan.md`, `bitacora.md`, `impacto.md`, `cheatsheet.md`).

---

## Acuerdos del equipo
- **Ramas:** `feat/<descripcion>`, `fix/<descripcion>`, `docs/<descripcion>` (o `feature/<issue>-<nombre>` cuando está vinculado a un issue).
- **Commits:** Conventional Commits pequeños y enfocados (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `ci:`, `chore:`).
- **Revisión y CI:** nadie mergea a `main` con el pipeline de GitHub Actions en rojo (`npm ci`, `npm run check`, `npm run build` en `api/` y `web/`).
- **Calidad y seguridad:** TypeScript `strict: true` sin `any`, consultas SQL 100 % parametrizadas, cero archivos `.env` ni secretos en el repo, y revisión crítica de toda propuesta de la IA antes de commitear.
- **Seguimiento:** checkpoint al inicio (plan y contrato OpenAPI), mitad (tests y seguridad) y cierre (recorrido completo en vivo, clon limpio del README y pipeline en verde en `main`).

---

## Riesgos y cómo los manejamos
| Riesgo | Qué hacemos si pasa |
| --- | --- |
| Diferencias de contrato entre `web/` y `api/` (por ejemplo `precio` vs. `precioUnitario` o `pendiente` vs. `recibido`) | Tomamos `docs/openapi.yaml` como contrato único y validamos ambos lados con tests de integración y Testing Library antes de mergear. |
| Problemas de conexión a MySQL 8 local (`caching_sha2_password` o puerto distinto) | Documentamos `DB_PORT=3306`, `DB_SSL` y `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` en `api/.env.example` y `README.md`, y desacoplamos los tests usando `node:sqlite` en memoria. |
| Accesos cruzados entre cooperativas (IDOR / `OWASP A01:2025`) | Toda ruta sensible valida token Bearer firmado y pertenencia (`cooperativaId === usuario.cooperativaId`), cubierta por tests automáticos que fallan si se rompe el control. |
| Alucinaciones o sobre-alcance de la IA (dependencias no pedidas o código fuera del MVP) | Aplicamos `AGENTS.md`, skills en `.agents/skills/`, revisión diff por diff antes de cada commit y pruebas rompiendo reglas a propósito. |
| Fallos de usabilidad en celular durante la feria | Diseñamos la interfaz mobile-first con CSS Modules, controles táctiles de al menos `40–48px` y navegación simple por pestañas según rol. |
