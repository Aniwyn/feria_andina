# Feria Andina · Cardón Software (MVP v1.0.0)

Aplicación web mobile-first para que cooperativas regionales (como *Manos de la Quebrada*) publiquen su catálogo con control de stock, gestionen pedidos y consulten sus ventas por producto y por mes, sin perder ventas entre cuadernos y mensajes sueltos.

## Alcance del MVP

- **RF1 · Login simple con dos roles:** `cooperativa` y `comprador` (`POST /auth/login`, contraseñas con `scrypt` y tokens Bearer firmados `HMAC-SHA256`).
- **RF2 · ABM de productos con stock:** cada cooperativa publica, actualiza precio/stock y da de baja sus propios productos (`GET/POST/PUT/DELETE /productos`) con aislamiento estricto por cooperativa (`403` ante accesos cruzados).
- **RF3 · Armado y confirmación de pedidos:** el comprador elige una cooperativa, arma su pedido respetando el stock disponible y confirma (`POST /pedidos`, `409` si no hay stock).
- **RF4 · Gestión de estados del pedido:** la cooperativa avanza sus pedidos por `recibido → preparado → entregado` (o `cancelado` con restitución automática de stock) desde el celular (`GET /pedidos`, `PATCH /pedidos/:id/estado`).
- **RF5 · Panel de ventas:** reporte de ventas agregadas por producto y por mes con filtro opcional `YYYY-MM` (`GET /reportes/ventas`), excluyendo pedidos cancelados y aislado por cooperativa.

## Estructura del repositorio

```text
.
├── api/                    # Backend REST (Node.js 22 + Express + TypeScript strict + Zod + MySQL)
│   ├── db/schema.sql       # Esquema MySQL completo (cooperativas, usuarios, productos, pedidos, pedido_items)
│   ├── src/                # config, db, domain, errors, middlewares, models, validations, repositories, services, controllers, routes, scripts/seed.ts
│   ├── tests/              # Tests unitarios (casos borde) e integración (Supertest + node:sqlite :memory:)
│   └── .env.example        # Plantilla de variables de entorno del backend
├── web/                    # Frontend SPA mobile-first (React 19 + Vite + TypeScript strict + Redux Toolkit + CSS Modules)
│   ├── src/                # LoginForm, Catalogo, TarjetaProducto, CarritoPedido, GestionProductos, GestionPedidos, PanelVentas + tests Testing Library
│   └── .env.example        # Plantilla de variables de entorno del frontend
├── docs/                   # OpenAPI 3.1 (docs/openapi.yaml), contratos y bitácoras M1–M6
├── .agents/skills/         # Skills reutilizables (nuevo-endpoint, debug-error, refactor-seguro, describir-pr)
├── .github/workflows/      # CI en GitHub Actions (npm ci, typecheck, lint, test, build)
├── AGENTS.md               # Reglas compartidas para asistentes de IA
└── CHANGELOG.md            # Historial de versiones (Keep a Changelog + SemVer)
```

## Requisitos previos

- **Node.js 22+** (LTS) y **npm 10+**
- **MySQL 8** en ejecución *(solo necesario para levantar la app en vivo; los tests corren con SQLite en memoria vía `node:sqlite` sin servidor externo)*

## Instalación y puesta en marcha en local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Aniwyn/feria_andina.git
cd feria_andina
```

### 2. Configurar variables de entorno

Copiar las plantillas `.env.example` (nunca commitear archivos `.env` reales):

```bash
# Linux / macOS / PowerShell
cp api/.env.example api/.env
cp web/.env.example web/.env
```
*(En Windows `cmd.exe`: `copy api\.env.example api\.env` y `copy web\.env.example web\.env`.)*

Editar `api/.env` con tus datos de MySQL local:

| Variable | Default | Descripción |
| --- | --- | --- |
| `PORT` | `3001` | Puerto HTTP de la API |
| `DB_HOST` | `localhost` | Host de MySQL |
| `DB_PORT` | `3306` | Puerto de MySQL |
| `DB_USER` | *(obligatoria)* | Usuario de MySQL |
| `DB_PASSWORD` | `""` | Contraseña de MySQL |
| `DB_NAME` | `feria_andina` | Nombre de la base de datos |
| `DB_SSL` | `false` | Habilita TLS hacia MySQL (`true` / `false`) |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | `false` | Poner en `true` en MySQL 8 local sin TLS (`caching_sha2_password`) |
| `AUTH_SECRET` | *(dev default)* | Secreto (mín. 16 caracteres) para firmar tokens Bearer HMAC-SHA256 |
| `COOPERATIVA_TOKENS` | `""` | Tokens estáticos opcionales (`token:cooperativaId`) |

### 3. Crear la base de datos y cargar datos de demostración

Crear la base vacía en MySQL:

```sql
CREATE DATABASE IF NOT EXISTS feria_andina;
```

Instalar dependencias del backend y ejecutar el script de seed (crea todas las tablas de `api/db/schema.sql` y carga 2 cooperativas, 3 usuarios demo, productos y pedidos históricos para ver el panel de ventas):

```bash
cd api
npm ci
npm run db:seed
npm run dev
```

### 4. Levantar el frontend

En otra terminal:

```bash
cd web
npm ci
npm run dev
```

Abrí `http://localhost:5173` (se adapta a pantalla de celular o escritorio).

## Recorrido completo en vivo (cuentas demo · clave `feria2026`)

1. **Publicar (RF1 + RF2):** ingresá como **Rosa Vilte** (`rosa@manosdelaquebrada.org` / `feria2026`) → pestaña **Productos (ABM)** → publicá un producto nuevo o editá su stock.
2. **Pedir (RF3):** cerrá sesión e ingresá como **Comprador** (`comprador@feriaandina.org` / `feria2026`) → elegí *Manos de la Quebrada* → agregá productos al carrito (no permite superar el stock) y tocá **Confirmar pedido**.
3. **Cambiar estado (RF4):** volvé a ingresar como **Rosa Vilte** → pestaña **Pedidos** → avanzá el pedido recién recibido por **Marcar preparado** → **Marcar entregado** (si ingresás como `carlos@tejidosdelapuna.org`, verás que no puede ver ni tocar los productos ni pedidos de Rosa).
4. **Ver ventas (RF5):** en la pestaña **Ventas** de Rosa consultá los totales vendidos, el ranking por producto y el resumen por mes (con filtro `YYYY-MM`).

## Scripts de verificación

Ejecutar dentro de `api/` o `web/` (no requieren MySQL levantado):

| Comando | Descripción |
| --- | --- |
| `npm run check` | Ejecuta `typecheck`, `lint` y `test` en secuencia |
| `npm run build` | Compila la aplicación para producción |
| `npm run typecheck` | Verificación estricta de TypeScript (sin `any`) |
| `npm run lint` | Análisis estático con ESLint |
| `npm test` | Tests con Vitest (43 en `api/`, 8 en `web/`) |
| `npm run test:coverage` | *(solo `api/`)* Reporte de cobertura con V8 |
| `npm run db:seed` | *(solo `api/`)* Crea tablas y carga datos demo en MySQL |

## Próximos pasos (fuera del MVP)

Por decisión de producto, quedaron explícitamente fuera de esta primera entrega y se planifican para fases posteriores:
- **Pagos en línea** (integración con pasarelas locales y conciliación de cobros).
- **Envíos con seguimiento** (cálculo de flete, puntos de retiro y tracking).
- **Notificaciones automáticas** (WhatsApp / email al cambiar el estado del pedido).
- **App móvil nativa / PWA offline-first** para ferias con conectividad limitada.
- **Transacciones SQL explícitas (`BEGIN/COMMIT`)** y optimización de consultas en lote en `PedidosService`.

## Documentación y bitácoras

- **Plan de trabajo y backlog:** [`docs/plan.md`](docs/plan.md)
- **Contrato OpenAPI 3.1:** [`docs/openapi.yaml`](docs/openapi.yaml)
- **Bitácora de prompts y decisiones:** [`docs/bitacora.md`](docs/bitacora.md)
- **Medición de impacto de la IA:** [`docs/impacto.md`](docs/impacto.md)
- **Cheatsheet del equipo:** [`docs/cheatsheet.md`](docs/cheatsheet.md)
- **Historial de versiones:** [`CHANGELOG.md`](CHANGELOG.md)
- **Guía de IA:** [`AGENTS.md`](AGENTS.md)
- **Bitácoras por módulo:** [M1](docs/comparativa-m1.md) · [M2](docs/bitacora-m2.md) · [M3](docs/bitacora-m3.md) · [M4](docs/bitacora-m4.md) · [M5](docs/bitacora-m5.md) · [M6](docs/bitacora-m6.md)
