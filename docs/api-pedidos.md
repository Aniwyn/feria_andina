# Diseño de API · Pedidos de Feria Andina

Documento incremental construido mediante una cadena de 4 prompts revisados paso a paso (Módulo 2). Sirve como contrato y guía de implementación para `api/`.

---

## 1. Modelo de datos

### Entidades

#### `Cooperativa`
| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` (UUID) | Identificador único |
| `nombre` | `string` | Nombre de la cooperativa (ej. `"Manos de la Quebrada"`) |
| `localidad` | `string` | Localidad de origen (ej. `"Tilcara, Jujuy"`) |
| `activa` | `boolean` | Indica si puede recibir pedidos |

#### `Producto`
| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` (UUID) | Identificador único |
| `cooperativaId` | `string` (FK → `Cooperativa.id`) | Cooperativa productora |
| `nombre` | `string` | Nombre del producto |
| `precioUnitario` | `number` | Precio vigente en ARS (`>= 0`) |
| `stock` | `number` | Unidades disponibles (entero `>= 0`) |
| `activo` | `boolean` | Si está disponible en catálogo (evita borrado físico de productos con historial) |

#### `Pedido`
| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` (UUID) | Identificador único |
| `cooperativaId` | `string` (FK → `Cooperativa.id`) | Cooperativa a la que pertenece el pedido |
| `estado` | `EstadoPedido` | `'pendiente' \| 'preparado' \| 'entregado' \| 'cancelado'` |
| `total` | `number` | Total calculado y redondeado a 2 decimales al crear el pedido |
| `creadoEn` | `string` (ISO 8601) | Fecha/hora de creación |
| `actualizadoEn` | `string` (ISO 8601) | Fecha/hora de última modificación |

#### `PedidoItem`
| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` (UUID) | Identificador único |
| `pedidoId` | `string` (FK → `Pedido.id`) | Pedido al que pertenece |
| `productoId` | `string` (FK → `Producto.id`) | Producto incluido |
| `cantidad` | `number` | Cantidad solicitada (entero `>= 1`) |
| `precioUnitario` | `number` | Snapshot del precio del producto al momento de crear el pedido |
| `descuento` | `number` | Proporción de descuento en `[0, 1]` (default `0`) |

### Relaciones y reglas de dominio aprobadas
- `Cooperativa` 1 ── N `Producto`
- `Cooperativa` 1 ── N `Pedido` *(un pedido pertenece a **una sola cooperativa**; todos sus `PedidoItem` deben corresponder a productos de esa cooperativa)*.
- `Pedido` 1 ── N `PedidoItem` N ── 1 `Producto`
- **Precio histórico:** al crear un pedido se guarda un snapshot de `precioUnitario` en cada `PedidoItem` y el `total` en `Pedido`, para que futuros cambios de precio en el catálogo no alteren pedidos previos.
- **Ciclo de estados (`EstadoPedido`):**
  - `pendiente` → `preparado` | `cancelado`
  - `preparado` → `entregado` | `cancelado`
  - `entregado` y `cancelado` son estados finales (sin transiciones salientes).

---

## 2. Contrato de endpoints REST

Alcance del MVP: 3 endpoints para crear, consultar y actualizar el estado de pedidos (sin pagos, envíos ni listado masivo en esta versión).

| Método y ruta | Propósito | Body de ejemplo | Respuestas |
| --- | --- | --- | --- |
| `POST /pedidos` | Crear un pedido nuevo (descuenta stock y calcula total) | `{ "cooperativaId": "coop-1", "items": [{ "productoId": "prod-1", "cantidad": 2, "descuento": 0.1 }] }` | `201 Created` con el pedido creado · `400` datos inválidos o producto de otra cooperativa · `404` cooperativa o producto inexistente · `409` stock insuficiente o cooperativa/producto inactivo |
| `GET /pedidos/:id` | Consultar un pedido por ID con sus ítems | — | `200 OK` con el pedido y sus `items` · `400` ID con formato inválido · `404` pedido no encontrado |
| `PATCH /pedidos/:id/estado` | Cambiar el estado del pedido respetando las transiciones válidas (si pasa a `cancelado`, restituye el stock) | `{ "estado": "preparado" }` | `200 OK` con el pedido actualizado · `400` estado inválido · `404` pedido no encontrado · `409` transición de estado no permitida |

### Ejemplo de respuesta exitosa (`201 Created` / `200 OK`)
```json
{
  "id": "ped-101",
  "cooperativaId": "coop-1",
  "estado": "pendiente",
  "total": 1800,
  "creadoEn": "2026-12-03T23:50:00.000Z",
  "actualizadoEn": "2026-12-03T23:50:00.000Z",
  "items": [
    {
      "id": "item-1",
      "productoId": "prod-1",
      "cantidad": 2,
      "precioUnitario": 1000,
      "descuento": 0.1
    }
  ]
}
```

### Formato estándar de error
```json
{
  "error": "Stock insuficiente para el producto prod-1"
}
```

### Reglas de comportamiento aprobadas
- Al crear un pedido (`POST /pedidos`), se descuenta el stock de cada producto y se persiste el snapshot de `precioUnitario` y `total`.
- Al cancelar un pedido (`PATCH /pedidos/:id/estado` con `{ "estado": "cancelado" }` desde `pendiente` o `preparado`), se **restituye el stock** de sus ítems.

---

## 3. Estructura en Express (`api/`)

Organización por capas alineada con `AGENTS.md`, separando `app.ts` (testeable con Supertest) de `server.ts`:

```text
api/
├── src/
│   ├── app.ts                          # Instancia de Express, middlewares globales y montaje de rutas
│   ├── server.ts                       # Validación de entorno y arranque del servidor (app.listen)
│   ├── config/
│   │   └── env.ts                      # Esquema Zod para variables de entorno al iniciar
│   ├── middlewares/
│   │   ├── validate.ts                 # Middleware genérico de validación con Zod (body/params/query)
│   │   └── errorHandler.ts             # Middleware centralizado de errores -> HTTP + { error: string }
│   ├── errors/
│   │   └── AppError.ts                 # Error de negocio tipado con statusCode (400, 404, 409)
│   ├── models/
│   │   └── pedidos.types.ts            # Tipos de dominio (Cooperativa, Producto, Pedido, PedidoItem, EstadoPedido)
│   ├── validations/
│   │   └── pedidos.schema.ts           # Esquemas Zod para cada endpoint de pedidos
│   ├── repositories/
│   │   ├── cooperativas.repository.ts  # Acceso a cooperativas
│   │   ├── productos.repository.ts     # Consulta y actualización de stock de productos
│   │   └── pedidos.repository.ts       # Persistencia y consulta de pedidos e ítems
│   ├── services/
│   │   └── pedidos.service.ts          # Lógica de negocio (cooperativa única, stock, total, transiciones)
│   ├── controllers/
│   │   └── pedidos.controller.ts       # Handlers HTTP finos (sin lógica de negocio)
│   └── routes/
│       └── pedidos.routes.ts           # Definición de rutas /pedidos
└── tests/
    └── pedidos.test.ts                 # Tests de integración con Vitest + Supertest
```

### Flujo de una petición
`Route` → `Middleware Zod (validate)` → `Controller` → `Service` → `Repository` → *(ante error: `AppError` → `errorHandler` → `{ error: string }`)*.

---

## 4. Validaciones y errores HTTP

Todas las respuestas de error devuelven un JSON consistente `{ "error": string }`.

### 4.1 `POST /pedidos`
| Validación | Capa | Código HTTP | Mensaje `{ error }` de ejemplo |
| --- | --- | --- | --- |
| `cooperativaId` faltante o vacío | Zod | `400` | `"cooperativaId es obligatorio"` |
| `items` faltante o array vacío (`length === 0`) | Zod | `400` | `"El pedido no tiene productos"` |
| `productoId` faltante o vacío en algún ítem | Zod | `400` | `"productoId es obligatorio"` |
| `cantidad` no entera, `NaN` o `<= 0` (incluye negativas) | Zod | `400` | `"Cantidad inválida"` |
| `descuento` definido fuera de `[0, 1]` o no finito | Zod | `400` | `"El descuento debe estar entre 0 y 1"` |
| `productoId` duplicado dentro de `items` | Zod | `400` | `"No se permiten productos duplicados en el mismo pedido"` |
| Cooperativa no existe | Service | `404` | `"Cooperativa no encontrada"` |
| Algún producto no existe | Service | `404` | `"Producto no encontrado: <productoId>"` |
| Algún producto no pertenece a `cooperativaId` | Service | `400` | `"El producto <productoId> no pertenece a la cooperativa indicada"` |
| Cooperativa inactiva (`activa === false`) | Service | `409` | `"La cooperativa no está activa para recibir pedidos"` |
| Producto inactivo (`activo === false`) | Service | `409` | `"El producto <productoId> no está disponible"` |
| Stock insuficiente (`producto.stock < item.cantidad`) | Service | `409` | `"Stock insuficiente para el producto <productoId>"` |

### 4.2 `GET /pedidos/:id`
| Validación | Capa | Código HTTP | Mensaje `{ error }` de ejemplo |
| --- | --- | --- | --- |
| `:id` vacío o con formato inválido | Zod (`params`) | `400` | `"ID de pedido inválido"` |
| Pedido inexistente | Service | `404` | `"Pedido no encontrado"` |

### 4.3 `PATCH /pedidos/:id/estado`
| Validación | Capa | Código HTTP | Mensaje `{ error }` de ejemplo |
| --- | --- | --- | --- |
| `:id` vacío o con formato inválido | Zod (`params`) | `400` | `"ID de pedido inválido"` |
| `estado` faltante o fuera de `'pendiente' \| 'preparado' \| 'entregado' \| 'cancelado'` | Zod (`body`) | `400` | `"Estado de pedido inválido"` |
| Pedido inexistente | Service | `404` | `"Pedido no encontrado"` |
| Transición de estado no permitida (ej. `entregado` → `cancelado`, `pendiente` → `entregado` o mismo estado) | Service | `409` | `"Transición de estado no permitida: <actual> -> <nuevo>"` |

### 4.4 Errores globales (`errorHandler.ts`)
| Situación | Código HTTP | Respuesta |
| --- | --- | --- |
| JSON mal formado en el body (`SyntaxError` de `express.json()`) | `400` | `{ "error": "JSON inválido en el cuerpo de la solicitud" }` |
| Error inesperado no controlado | `500` | `{ "error": "Error interno del servidor" }` *(sin exponer stack traces al cliente)* |
