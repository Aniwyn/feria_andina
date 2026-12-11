# Bitácora de prompts y decisiones · Feria Andina

Registro consolidado de las decisiones técnicas y de producto más relevantes tomadas con asistencia de IA a lo largo del proyecto. El detalle granular por módulo también se conserva en [M1](comparativa-m1.md), [M2](bitacora-m2.md), [M3](bitacora-m3.md), [M4](bitacora-m4.md), [M5](bitacora-m5.md) y [M6](bitacora-m6.md).

---

## 2026-12-03 · Comparativa de herramientas y reglas del repositorio (M1)
- **Quién:** Alexis (`@Aniwyn`)
- **Herramienta:** Antigravity y Claude Code
- **Prompt:** Prompt idéntico para implementar `calcularTotal(items)` en `web/src/carrito/calcularTotal.ts` con tests en Vitest (carrito vacío, producto con descuento y cantidad negativa).
- **Qué propuso la IA:** Antigravity creó solo la función y 4 tests respetando cambios mínimos; Claude Code inicializó todo `web/` (Vite + React + TS + Vitest + ESLint + Prettier) en un commit separado e implementó la función con 3 tests.
- **Decisión:** 🟡 ajustado
- **Por qué:** Ambas implementaciones omitían validar descuentos fuera de `[0, 1]` y precios negativos, y faltaba `.github/copilot-instructions.md` además de `AGENTS.md`.
- **Cómo lo verificamos:** Ejecución de `vitest`, `tsc -b`, `eslint`, `vite build` y auditoría contra la rúbrica (`docs/comparativa-m1.md`).

## 2026-12-03 · Diseño incremental de la API de pedidos y biblioteca de skills (M2)
- **Quién:** Alexis (`@Aniwyn`)
- **Herramienta:** Antigravity
- **Prompt:** Cadena de 4 prompts incrementales (modelo de datos → contrato REST → estructura en Express → validaciones/errores HTTP) + creación de 3 skills en `.agents/skills/` (`nuevo-endpoint`, `debug-error`, `refactor-seguro`).
- **Qué propuso la IA:** Modelo de 4 entidades (`Cooperativa`, `Producto`, `Pedido`, `PedidoItem`), 3 endpoints REST, arquitectura por capas y matriz de códigos HTTP (`400`, `404`, `409`, `500`).
- **Decisión:** 🟡 ajustado
- **Por qué:** El equipo definió explícitamente reglas de negocio que no debían quedar a criterio de la IA: pedido limitado a **una sola cooperativa**, **snapshot de precio histórico**, **restitución de stock al cancelar** y rechazo `400` ante `productoId` duplicado.
- **Cómo lo verificamos:** Revisión cruzada entre `docs/api-pedidos.md`, `AGENTS.md` y los ejemplos few-shot de `.agents/skills/nuevo-endpoint/SKILL.md`.

## 2026-12-04 · Motor SQL MySQL y catálogo con Redux sin `useState` duplicado (M3)
- **Quién:** Alexis (`@Aniwyn`)
- **Herramienta:** Antigravity (usando `.agents/skills/nuevo-endpoint/SKILL.md`)
- **Prompt:** Implementar `GET /productos` paginado con SQL parametrizado y catálogo React + Redux Toolkit + CSS Modules + Testing Library.
- **Qué propuso la IA:** Propuso inicialmente SQLite como motor principal y, en `Catalogo.tsx`, un `useState` local con dos `useEffect` sin `AbortController`.
- **Decisión:** 🔴 descartado (SQLite como motor de producción) / 🟡 ajustado (`Catalogo.tsx` y `catalogoSlice.ts`)
- **Por qué:** El entorno real usa **MySQL (`mysql2/promise`)** y el `useState` duplicaba `pagina` del slice Redux provocando doble fetch y riesgo de *race condition* al cambiar de cooperativa.
- **Cómo lo verificamos:** `npm run check` en `api/` (10/10) y `web/` (4/4), más 2 pruebas rompiendo código a propósito (`offset` en repositorio y `stock === 0` en `TarjetaProducto`) confirmando que los tests fallan.

## 2026-12-04 · Casos borde, refactors seguros y corrección OWASP A01:2025 (M4)
- **Quién:** Alexis (`@Aniwyn`)
- **Herramienta:** Antigravity (usando `.agents/skills/refactor-seguro/SKILL.md` y `.agents/skills/debug-error/SKILL.md`)
- **Prompt:** Generar casos borde de descuentos/totales, diagnosticar smells en `PedidosService` sin cambiar código y auditar seguridad OWASP Top 10:2025.
- **Qué propuso la IA:** 10 casos borde (3 fuera del MVP: cupones, multimoneda e IVA), 3 smells en `pedidos.service.ts` y detección de **IDOR (`A01:2025 Broken Access Control`)** en `GET /pedidos/:id` y `PATCH /pedidos/:id/estado`.
- **Decisión:** 🟡 ajustado (se descartaron 3 casos fuera del MVP y se sumó `precio = 0`; se refactorizaron 2 smells en commits separados `5f64122` y `0a2e57a`) / 🟢 aceptado (fix OWASP A01:2025 en `9de94fe`).
- **Por qué:** Asegurar cobertura real de límites y cerrar el acceso no autorizado entre cooperativas antes del deploy.
- **Cómo lo verificamos:** Flujo rojo → verde en `api/tests/pedidos.seguridad.test.ts` (3/4 fallaron antes del fix, 4/4 pasaron después), cobertura V8 (`71.85 %` global, `100 %` en `totales.ts`) y `npm audit`.

## 2026-12-04 · Conexión MySQL 8 local, CI con Actions v7 y README en clon limpio (M5)
- **Quién:** Alexis (`@Aniwyn`)
- **Herramienta:** Antigravity (usando `.agents/skills/describir-pr/SKILL.md`)
- **Prompt:** Generar `README.md`, `docs/openapi.yaml`, `CHANGELOG.md`, `.github/workflows/ci.yml` y `/describir-pr`, y diagnosticar error `500` al probar `GET /productos` en local.
- **Qué propuso la IA:** Workflow CI con `permissions: contents: read` y `actions/checkout@v7` + `actions/setup-node@v7`, más soporte por entorno `DB_SSL` / `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` y logs de servidor en `errorHandler.ts`.
- **Decisión:** 🟡 ajustado
- **Por qué:** Al comparar `docs/openapi.yaml` con las rutas faltaban ejemplos de `productoId` duplicado, `.max(50)`, JSON mal formado y orden `401/400/404/403`; en `README.md` faltaban aclaraciones para MySQL 8 local y `cmd.exe`.
- **Cómo lo verificamos:** Prueba en clon limpio, [PR #1](https://github.com/Aniwyn/feria_andina/pull/1), corrida real en rojo ([47388108679](https://github.com/Aniwyn/feria_andina/actions/runs/47388108679)) y corrida real en verde ([47388512718](https://github.com/Aniwyn/feria_andina/actions/runs/47388512718)).

## 2026-12-04 · MVP completo RF1–RF5 sin dependencias extra y Panel de Ventas (M6)
- **Quién:** Alexis (`@Aniwyn`)
- **Herramienta:** Antigravity
- **Prompt:** Completar login de 2 roles (`cooperativa` y `comprador`), ABM de productos con ownership, flujo `recibido → preparado → entregado`, panel de ventas por producto y por mes, y UI mobile-first sin sumar dependencias `npm`.
- **Qué propuso la IA:** Autenticación con `node:crypto` (`scrypt` + `HMAC-SHA256`), SQL parametrizado portable (`SUBSTR(p.creado_en, 1, 7)`) para `GET /reportes/ventas`, `npm run db:seed` y vistas responsive en CSS Modules.
- **Decisión:** 🟢 aceptado (verificando alineación de estado inicial `recibido` y contratos front/back)
- **Por qué:** Cubre el recorrido completo en vivo sin sumar peso ni vulnerabilidades de terceros y mantiene cero `any` en todo el proyecto.
- **Cómo lo verificamos:** 43/43 tests en `api/` (incluido `api/tests/mvp.test.ts`), 8/8 tests en `web/`, clon limpio (`api=(0,0,0) web=(0,0,0)`) y CI en verde en `main` ([47394633889](https://github.com/Aniwyn/feria_andina/actions/runs/47394633889)).

## 2026-12-11 · Filtro del catálogo por técnica artesanal (HU-6 · v1.1.0)
- **Quién:** Alexis (`@Aniwyn`)
- **Herramienta:** Antigravity
- **Prompt:** Implementar de punta a punta la historia *"Como compradora, quiero filtrar el catálogo por técnica, para encontrar rápido lo que busco"* respetando `AGENTS.md`, OpenAPI y ramas con PR hacia `main`.
- **Qué propuso la IA:** Definir `tecnica` como enum controlado (`telar`, `tejido`, `ceramica`, `cesteria`, `alimentos`, `otros`, default `'otros'`) validado con Zod, consulta SQL parametrizada `AND tecnica = ?`, estado `tecnica` en `catalogoSlice` (sin `useState` duplicado), chips táctiles en `Catalogo` y selector de técnica en `GestionProductos`.
- **Decisión:** 🟢 aceptado
- **Por qué:** Un enum evita inconsistencias de escritura libre, protege contra entradas arbitrarias con `400`, mantiene compatibilidad retroactiva con `POST /productos` (default `'otros'`) y mejora la experiencia táctil desde el celular.
- **Cómo lo verificamos:** 50/50 tests en `api/` (incluyendo inyección/técnicas inválidas `400`, normalización, paginación y SQLite real), 10/10 tests en `web/` (Testing Library sobre chips, estado vacío y limpieza de filtro), `typecheck`, `lint` y `build` en verde en ambos paquetes.
