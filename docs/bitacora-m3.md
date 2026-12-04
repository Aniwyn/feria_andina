# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada
**Antigravity** (apoyado en `AGENTS.md` y la skill `.agents/skills/nuevo-endpoint/SKILL.md` creada en el Módulo 2).

## Decisiones sobre el código de la IA

### 1. Motor SQL para `GET /productos` (propuesta inicial con SQLite)
- **Decisión:** 🔴 descartar (SQLite) / 🟡 ajustar a MySQL (`localhost:3006`)
- **Por qué:** Antes de instalar dependencias, la IA propuso SQLite con `node:sqlite` para evitar levantar un motor externo, pero el entorno real del proyecto utiliza **MySQL en `localhost:3006`**. Aceptar SQLite habría desalineado la sintaxis DDL, el manejo de decimales y el driver real del backend.
- **Qué cambié:** Se configuró `mysql2/promise` con `api/.env.example` (sin credenciales reales), validación de variables de entorno con Zod (`api/src/config/env.ts`), esquema MySQL con índice compuesto `idx_productos_catalogo (cooperativa_id, activo, nombre, id)` (`api/db/schema.sql`) e inyección de interfaz `SqlClient` para mantener tests rápidos y determinísticos sin depender de una instancia viva.

### 2. Endpoint `GET /productos` con Express, Zod, SQL parametrizado y Supertest
- **Decisión:** 🟢 aceptar
- **Por qué:** Cumple todos los requisitos del Paso 1 y de `AGENTS.md`: separa `routes`, `controllers`, `services`, `repositories` y `validations`; usa únicamente placeholders `?` sin concatenación de strings; evita `SELECT *` proyectando solo las 4 columnas que usa el frontend (`id`, `nombre`, `precio_unitario AS precio`, `stock`); pagina de a 20 con orden determinístico (`ORDER BY nombre ASC, id ASC`); responde `400` con `{ error }` ante parámetros inválidos; y pasó 10/10 tests con Supertest, `typecheck`, `lint` y `build`.
- **Qué cambié:** Sin cambios funcionales; se verificó especialmente que `pool.query(sql, params)` evita el problema de prepared statements de MySQL con `LIMIT ? OFFSET ?` manteniendo parametrización segura y que `Number(row.precio)` garantiza tipo numérico incluso cuando MySQL retorna `DECIMAL` como string.

### 3. Manejo de paginación, cambio de cooperativa y cancelación de requests en `Catalogo` y `catalogoSlice`
- **Decisión:** 🟡 ajustar
- **Por qué:** La primera versión generada por la IA mantenía la página en un `useState` local con dos `useEffect` separados en `web/src/components/Catalogo/Catalogo.tsx` (duplicando el estado `pagina` que ya vivía en Redux) y no cancelaba requests en vuelo. Al cambiar de cooperativa desde una página > 1 se disparaba un primer `fetch` con la página anterior y existía riesgo de *race condition* o de mostrar un error espurio al abortar.
- **Qué cambié:** Se eliminó `useState` de `Catalogo.tsx` dejando toda la fuente de verdad (`items`, `pagina`, `porPagina`, `cooperativaId`, `estado`, `error`) en `catalogoSlice`, se propagó `AbortSignal` desde `createAsyncThunk` hasta `fetch` (`web/src/services/catalogoApi.ts`), se agregó `promesa.abort()` al desmontar o al cambiar de página/cooperativa y se filtró `action.meta.aborted` en el reducer `rejected` de `web/src/store/catalogoSlice.ts`.

### 4. Componente `TarjetaProducto`, CSS Modules y tests con Testing Library
- **Decisión:** 🟢 aceptar
- **Por qué:** Usa tipado estricto sin `any`, hooks tipados (`useAppDispatch`, `useAppSelector`), estilos encapsulados con CSS Modules (`TarjetaProducto.module.css` y `Catalogo.module.css`), `key={producto.id}` estable en el listado, formato de moneda en pesos argentinos (`Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })`) y muestra **«Sin stock»** cuando `stock === 0`. Los tests consultan por rol (`getByRole('heading', ...)`) y por texto (`getByText`), evitando acoplarse a detalles de implementación.
- **Qué cambié:** Ningún cambio; se sumaron también tests de integración de `Catalogo` con el store real de Redux (`createAppStore`) cubriendo estados de carga, éxito y error.

## Prueba de los tests

Se introdujeron dos fallos intencionales (uno en `api/` y otro en `web/`) y luego se revirtieron para confirmar que la suite detecta errores reales y no aprueba falsos positivos:

1. **Backend (`api/src/repositories/productos.repository.ts`):**
   - **Qué rompí a propósito:** cambié el cálculo de paginación `const offset = (pagina - 1) * porPagina;` por `const offset = pagina * porPagina;` (error *off-by-one* que salteaba la primera página de 20 productos).
   - **Qué tests fallaron:** en `api/tests/productos.test.ts` fallaron **2 de 10 tests**:
     - `devuelve 200 con productos de la cooperativa usando SQL parametrizado y solo columnas del front` → `expected [ 'coop-quebrada', 20, 20 ] to deeply equal [ 'coop-quebrada', 20, +0 ]`
     - `pagina de a 20 productos cuando se envía ?pagina=3` → `expected [ 'coop-quebrada', 20, 60 ] to deeply equal [ 'coop-quebrada', 20, 40 ]`

2. **Frontend (`web/src/components/TarjetaProducto/TarjetaProducto.tsx`):**
   - **Qué rompí a propósito:** cambié `const sinStock = producto.stock === 0;` por `const sinStock = producto.stock < 0;` para que un producto con stock `0` dejara de mostrar «Sin stock».
   - **Qué tests fallaron:** fallaron **2 de 4 tests**:
     - `TarjetaProducto > muestra "Sin stock" cuando el stock del producto es 0` → `Unable to find an element with the text: Sin stock` (el DOM mostró `Stock: 0`).
     - `Catalogo > muestra estado de carga y luego renderiza los productos obtenidos de la API` → `Unable to find an element with the text: Sin stock`.

Tras revertir ambos cambios, volvieron a pasar **10/10 tests en `api/`** y **4/4 tests en `web/`** junto con `typecheck` y `lint`.

## Lo que sumaría al AGENTS.md

1. **Base de datos y reglas SQL en `api/`:** explicitar **MySQL (`mysql2/promise`)** como motor del proyecto, exigir **consultas 100 % parametrizadas** (`?`, sin concatenación ni interpolación) y **prohibir `SELECT *`** proyectando solo las columnas que consume el cliente.
2. **Estado global y estilos en `web/`:** agregar **Redux Toolkit + React Redux** con hooks tipados (`useAppDispatch`, `useAppSelector`), **CSS Modules** para estilos de componentes y cancelación de thunks con `AbortSignal` en efectos que consultan la API.
3. **Verificación de calidad de tests:** incluir como buena práctica validar los tests generados por IA con una **prueba de rotura intencional** (introducir un bug temporal y confirmar que el test relevante falla) antes de dar por cerrada una feature.
