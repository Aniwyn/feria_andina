# Bitácora M2 · Diseño de la API de pedidos

## Herramienta usada
**Antigravity** (usando `AGENTS.md` como contexto compartido del repositorio y guardando cada sección aprobada de forma incremental en `docs/api-pedidos.md`).

## Cadena de prompts

### Paso 1 · Modelo de datos
- **Prompt:** Actuá como arquitecto backend senior en TypeScript/Node.js de Cardón Software. Diseñá el modelo de datos para el MVP de pedidos de Feria Andina (`Cooperativa`, `Producto`, `Pedido` y `PedidoItem`) con sus relaciones y ciclo de estados. Contexto: `AGENTS.md`. Restricciones: solo lo necesario para el MVP (sin pagos, envíos ni usuarios). Formato: tablas en Markdown listas para `docs/api-pedidos.md`.
- **Qué revisé:** Verifiqué que las entidades reflejaran el dominio de las cooperativas de Feria Andina, que no se mezclaran campos fuera del MVP, que los productos usaran baja lógica (`activo`) para no romper pedidos históricos y que las transiciones de `EstadoPedido` fueran coherentes.
- **Qué corregí y por qué:** Se definieron explícitamente dos reglas de dominio antes de aprobar: (1) cada `Pedido` pertenece a **una sola cooperativa** (`cooperativaId` en `Pedido`), evitando pedidos mixtos que complican la logística del MVP; y (2) cada `PedidoItem` guarda un **snapshot de `precioUnitario`** (y `Pedido` guarda `total`) para que cambios futuros en el catálogo no alteren pedidos ya confirmados.

### Paso 2 · Contrato de endpoints
- **Prompt:** Con el modelo de datos aprobado en `docs/api-pedidos.md` (sección 1) y `AGENTS.md`, proponé el contrato REST para crear un pedido (`POST /pedidos`), consultarlo (`GET /pedidos/:id`) y cambiar su estado (`PATCH /pedidos/:id/estado`). Restricciones: solo lo necesario para el MVP; errores en formato `{ error: string }`. Formato: tabla resumen + ejemplos JSON listos para `docs/api-pedidos.md`.
- **Qué revisé:** Controlé que los métodos HTTP, las rutas, el body de ejemplo y los códigos (`201`, `200`, `400`, `404`, `409`) cubrieran todos los escenarios del modelo aprobado y que el formato de error fuera uniforme.
- **Qué corregí y por qué:** Se acotó el alcance estrictamente a los 3 endpoints del MVP (descartando agregar `GET /pedidos` con filtros en esta etapa para evitar sobre-alcance) y se incorporó explícitamente la regla de **restitución de stock al cancelar un pedido** (`pendiente` o `preparado` → `cancelado`), evitando inconsistencias de inventario.

### Paso 3 · Estructura en Express
- **Prompt:** Con el modelo y el contrato aprobados en `docs/api-pedidos.md` (secciones 1 y 2) y `AGENTS.md`, definí la estructura de carpetas y responsabilidades de `api/src/` en Express + TypeScript + Zod + Vitest/Supertest. Restricciones: simple de navegar, separar `app.ts` (testeable) de `server.ts` y respetar la separación de capas. Formato: árbol de carpetas y flujo de petición en Markdown.
- **Qué revisé:** Verifiqué que la estructura respetara exactamente `AGENTS.md` (`routes`, `controllers`, `services`, `repositories`, `models`, `validations`), que `app.ts` quedara desacoplado de `server.ts` para poder correr Supertest sin levantar un puerto real y que hubiera un `errorHandler` centralizado.
- **Qué corregí y por qué:** Se confirmó explícitamente la organización **por capas globales** (en lugar de carpetas por módulo) para mantener coherencia directa con `AGENTS.md` y facilitar que cualquier integrante del equipo encuentre rápidamente dónde agregar validaciones, servicios o controladores en la clase en vivo.

### Paso 4 · Validaciones y errores
- **Prompt:** Con las secciones 1, 2 y 3 aprobadas en `docs/api-pedidos.md` y los aprendizajes de casos borde del Módulo 1, especificá qué se valida en cada endpoint (`POST /pedidos`, `GET /pedidos/:id`, `PATCH /pedidos/:id/estado`), en qué capa ocurre (`Zod` vs. `Service`), qué código HTTP responde y qué mensaje `{ error: string }` devuelve.
- **Qué revisé:** Contrasté que los errores de formato/entrada quedaran en `Zod` (`400`), la inexistencia de recursos en `Service` (`404`) y los conflictos de negocio en `Service` (`409`), y que se cubrieran los casos borde detectados en M1 (`descuento` fuera de `[0, 1]`, `NaN`, cantidades `<= 0` o no enteras, y JSON mal formado).
- **Qué corregí y por qué:** Se definió rechazar con `400` cuando un request envía el mismo `productoId` duplicado en `items` (en lugar de sumar cantidades silenciosamente), haciendo explícito el error para el cliente y evitando errores accidentales de doble carga en el carrito.

## Una decisión que tomó el equipo (y no la IA)
La IA podía modelar pedidos multi-cooperativa o recalcular totales dinámicamente desde el catálogo, pero el equipo decidió explícitamente **restringir cada pedido a una única cooperativa y persistir un snapshot del precio unitario y del total al momento de crearlo**, además de **restituir el stock automáticamente al cancelar** y **rechazar ítems con `productoId` duplicado con `400`**. Son decisiones de negocio (operación real de cooperativas locales, consistencia contable y prevención de errores de carga) que dependen del dominio de Feria Andina y no deben quedar libradas a la inferencia del modelo.

## Qué skill usaría más y por qué
La skill que más usaría en la próxima etapa es **`nuevo-endpoint`** (`.agents/skills/nuevo-endpoint/SKILL.md`), porque una vez cerrado el diseño en `docs/api-pedidos.md` el foco pasa a implementar y testear los endpoints de `api/` en Express + TypeScript + Zod. Tener ya codificados el contrato de errores `{ error: string }`, la separación por capas de `AGENTS.md` y ejemplos *few-shot* de tests con Vitest + Supertest reduce drásticamente el tiempo de revisión y asegura que todos los endpoints del equipo mantengan el mismo estilo desde la primera iteración.
