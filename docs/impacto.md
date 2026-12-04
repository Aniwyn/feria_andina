# Medición del impacto de la IA · Feria Andina

Evaluación honesta de **6 tareas representativas** del proyecto midiendo tiempo (incluyendo revisión y pruebas), calidad (errores detectados en review o tests) y retrabajo real.

| Tarea | Estimado sin IA | Real con IA | Errores encontrados | Retrabajo | ¿Valió la pena? |
| --- | --- | --- | --- | --- | --- |
| Diseño incremental de la API de pedidos (`docs/api-pedidos.md`) | 3 h | 1 h | 2 (regla de cooperativa única y duplicados de `productoId` no explícitos al inicio) | 1 ajuste por eslabón | **Sí** — encadenar 4 prompts dio un contrato sólido antes de escribir código |
| Catálogo `GET /productos` + `Catalogo`/`TarjetaProducto` con Redux | 5 h | 2 h | 2 (propuesta inicial con SQLite en vez de MySQL; `useState` duplicado sin `AbortSignal` en `Catalogo.tsx`) | 2 ajustes | **Sí** — aceleró mucho el boilerplate tipado y los tests, aunque exigió review atento en React/Redux |
| Tests con casos borde, refactors y fix OWASP A01:2025 (`api/`) | 4,5 h | 1,5 h | 3 (3 casos borde fuera del MVP propuestos por la IA; warnings de ESLint en `coverage/`; falso positivo en code review sobre `pool.query`) | 1 ajuste en lista de casos + 1 fix de ESLint | **Sí** — gran ahorro en suite Supertest/SQLite y validación rojo → verde |
| Puesta en marcha local con MySQL 8 (`DB_PORT` y `caching_sha2_password`) | 0,5 h | 0,75 h | 2 (`DB_PORT=3006` desalineado con `3306`; `errorHandler.ts` no imprimía el error 500 en servidor y ocultó `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`) | 2 iteraciones | **Dudoso / Neutro** — faltó diagnóstico directo de entorno al principio; cuando se agregó el log real se resolvió rápido |
| Pipeline CI (`ci.yml`), `README.md` y `docs/openapi.yaml` | 3 h | 1 h | 3 (faltaban ejemplos de error `400` y orden `401/400/404/403` en OpenAPI; notas de Windows y MySQL 8 en README) | 1 pasada de auditoría + prueba en clon limpio | **Sí** — validar versiones oficiales (`v7`) y probar el clon limpio dejó la automatización sólida |
| Cierre MVP RF1–RF5 (Auth `scrypt`/HMAC, ABM productos, estados y Panel de Ventas mobile-first) | 8 h | 2,5 h | 1 (estado inicial `pendiente` del diseño M2 vs. `recibido` requerido por RF4 en el brief) | 1 alineación en esquema y tests existentes | **Sí** — permitió entregar el recorrido completo con 51 tests y cero dependencias nuevas |

## Conclusiones honestas

- **Dónde más aportó la IA:** generación de estructuras repetitivas bien tipadas (capas Express + Zod, slices Redux Toolkit, tests de casos borde, especificación OpenAPI 3.1 y estilos CSS Modules), reduciendo el tiempo total en ~60 % manteniendo `strict: true` sin `any`.
- **Dónde la IA falló o generó retrabajo:** propuso casos fuera del MVP, duplicó estado en `useState` cuando ya existía en Redux, dio un falso positivo en code review sobre `pool.query` en `mysql2`, y al inicio silenció logs de servidor en `errorHandler.ts` complicando el debugging real de MySQL 8.
- **Regla que confirmó la medición:** la velocidad real solo se sostuvo gracias a `AGENTS.md`, las skills en `.agents/skills/`, los tests automáticos (`npm run check`) y la revisión crítica humana antes de cada commit.
