# Frontend · Catálogo de Productos (`web/`)

Documentación de la pantalla de catálogo en **React + TypeScript + Redux Toolkit** para **Feria Andina**.

## Arquitectura (`web/src/`)
- **Tipos (`types/producto.ts`):** `ProductoCatalogo` (`id`, `nombre`, `precio`, `stock`), `RespuestaCatalogo` y `EstadoCarga`.
- **Servicio HTTP (`services/catalogoApi.ts`):** consume `GET ${VITE_API_URL}/productos?cooperativaId=...&pagina=...` y extrae el campo `{ error }` ante respuestas HTTP de error.
- **Estado global (`store/catalogoSlice.ts`, `store/store.ts`):**
  - Slice `catalogo` con `createAsyncThunk` (`cargarCatalogo`).
  - Maneja explícitamente los estados `inactivo`, `cargando` (`pending`), `exito` (`fulfilled`) y `error` (`rejected`).
- **Hooks tipados (`hooks/redux.ts`):** `useAppDispatch` y `useAppSelector` creados con `.withTypes<AppDispatch>()` y `.withTypes<RootState>()` (sin `any`).
- **Componentes con CSS Modules:**
  - `Catalogo` (`components/Catalogo/Catalogo.tsx`): dispara `cargarCatalogo`, renderiza estados accesibles (`role="status"`, `role="alert"`), lista productos usando `key={producto.id}` y pagina de a 20 resultados.
  - `TarjetaProducto` (`components/TarjetaProducto/TarjetaProducto.tsx`): muestra nombre, precio formateado en pesos argentinos (`Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })`) y stock; si `stock === 0`, muestra **«Sin stock»**.

## Variables de entorno (`web/.env.example`)
- `VITE_API_URL`: URL base de la API (default `http://localhost:3001`).

## Comandos de verificación (dentro de `web/`)
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`
