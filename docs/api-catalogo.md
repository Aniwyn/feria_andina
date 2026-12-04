# API · Catálogo de Productos (`GET /productos`)

Documentación del endpoint de catálogo de productos por cooperativa en **Feria Andina** (`api/`).

## Contrato del endpoint

- **Método y ruta:** `GET /productos`
- **Descripción:** devuelve los productos activos de una cooperativa, ordenados alfabéticamente y paginados de a 20 resultados.

### Parámetros de consulta (Query Params)
| Parámetro | Tipo | Obligatorio | Default | Regla de validación (Zod) |
| --- | --- | --- | --- | --- |
| `cooperativaId` | `string` | Sí | — | Texto no vacío tras `trim()` |
| `pagina` | `number` (entero) | No | `1` | Entero positivo `>= 1` (`/^[1-9]\d*$/`) |

### Respuesta exitosa (`200 OK`)
```json
{
  "cooperativaId": "coop-quebrada",
  "pagina": 1,
  "porPagina": 20,
  "items": [
    {
      "id": "prod-1",
      "nombre": "Poncho de llama",
      "precio": 45000,
      "stock": 3
    },
    {
      "id": "prod-2",
      "nombre": "Quinoa orgánica 1kg",
      "precio": 4200.5,
      "stock": 0
    }
  ]
}
```

### Errores (`{ error: string }`)
| Código HTTP | Motivo | Ejemplo de respuesta |
| --- | --- | --- |
| `400` | Falta `cooperativaId` o está vacío | `{ "error": "cooperativaId es obligatorio" }` |
| `400` | `pagina` no es un entero `>= 1` (`0`, `-2`, `abc`, `1.5`, `""`) | `{ "error": "pagina debe ser un número entero mayor o igual a 1" }` |
| `500` | Error inesperado en base de datos | `{ "error": "Error interno del servidor" }` |

## Consulta SQL (MySQL)

```sql
SELECT id, nombre, precio_unitario AS precio, stock
FROM productos
WHERE cooperativa_id = ? AND activo = 1
ORDER BY nombre ASC, id ASC
LIMIT ? OFFSET ?
```

- **Seguridad:** 100 % parametrizada mediante placeholders `?` en `mysql2/promise` (sin concatenación ni interpolación de strings).
- **Proyección mínima:** evita `SELECT *`; proyecta exclusivamente las 4 columnas que consume `TarjetaProducto` (`id`, `nombre`, `precio`, `stock`).
- **Paginación determinística:** ordena por `nombre ASC, id ASC` con índice compuesto `idx_productos_catalogo (cooperativa_id, activo, nombre, id)` definido en `api/db/schema.sql`.

## Variables de entorno (`api/.env.example`)
- `PORT` (default `3001`)
- `DB_HOST` (default `localhost`)
- `DB_PORT` (default `3306`)
- `DB_USER` (obligatorio)
- `DB_PASSWORD` (default `""`)
- `DB_NAME` (default `feria_andina`)
- `DB_SSL` (default `false`)
- `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` (default `false`; usar `true` en MySQL 8 local sin TLS)
