# Feria Andina · Cardón Software

Aplicación web para la gestión del catálogo de productos y pedidos de cooperativas regionales (como *Manos de la Quebrada*), desarrollada en **TypeScript estricto** como un monorepo liviano (`web/` y `api/`).

## Estructura del repositorio

```text
.
├── api/                    # Backend REST (Node.js 22 + Express + TypeScript + Zod + MySQL)
│   ├── db/schema.sql       # Esquema DDL de tablas MySQL (cooperativas, productos, pedidos, pedido_items)
│   ├── src/                # Capas: config, db, domain, errors, middlewares, models, validations, repositories, services, controllers, routes
│   ├── tests/              # Tests unitarios y de integración (Vitest + Supertest + node:sqlite)
│   └── .env.example        # Plantilla de variables de entorno del backend
├── web/                    # Frontend SPA (React 19 + Vite + TypeScript + Redux Toolkit + CSS Modules)
│   ├── src/                # Componentes, hooks tipados, servicios HTTP, slice Redux, tipos y tests
│   └── .env.example        # Plantilla de variables de entorno del frontend
├── docs/                   # Contratos, especificación OpenAPI y bitácoras por módulo
├── .agents/skills/         # Biblioteca de skills reutilizables para asistentes de IA
├── .github/workflows/      # Pipeline de Integración Continua (GitHub Actions)
├── AGENTS.md               # Reglas compartidas para asistentes de IA
└── CHANGELOG.md            # Historial de versiones (Keep a Changelog + SemVer)
```

## Requisitos previos

- **Node.js 22+** (LTS) y **npm 10+**
- **MySQL 8** en ejecución (solo necesario para correr la API en vivo; los tests usan SQLite en memoria vía `node:sqlite`)

## Instalación y puesta en marcha

### 1. Clonar el repositorio

```bash
git clone https://github.com/Aniwyn/feria_andina.git
cd feria_andina
```

### 2. Preparar la base de datos MySQL

Crear la base `feria_andina` y ejecutar `api/db/schema.sql`:

```sql
CREATE DATABASE IF NOT EXISTS feria_andina;
USE feria_andina;
```

Luego ejecutar el contenido de `api/db/schema.sql` en tu cliente MySQL (Workbench, DBeaver o CLI `mysql`). Opcionalmente, cargar una cooperativa y productos de prueba para ver el catálogo inicial:

```sql
INSERT INTO cooperativas (id, nombre, localidad, activa) VALUES
  ('coop-quebrada', 'Manos de la Quebrada', 'Tilcara, Jujuy', 1);

INSERT INTO productos (id, cooperativa_id, nombre, precio_unitario, stock, activo) VALUES
  ('prod-1', 'coop-quebrada', 'Poncho de llama', 45000.00, 5, 1),
  ('prod-2', 'coop-quebrada', 'Quinoa orgánica 1kg', 4200.50, 12, 1),
  ('prod-3', 'coop-quebrada', 'Miel de caña artesanal', 3800.00, 0, 1);
```

### 3. Configurar variables de entorno

Copiar las plantillas `.env.example` (nunca commitear archivos `.env` reales):

```bash
# Linux / macOS / PowerShell
cp api/.env.example api/.env
cp web/.env.example web/.env
```
*(En Windows `cmd.exe`, usar `copy api\.env.example api\.env` y `copy web\.env.example web\.env`.)*

> **Importante para levantar `api/` contra MySQL 8 local:** editá `api/.env` con tu `DB_USER` y `DB_PASSWORD` reales, verificá que `DB_PORT` coincida con tu servidor (por defecto `3306`) y, si tu MySQL local usa `caching_sha2_password` sin TLS, habilitá `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` (o `DB_SSL=true`). Para ejecutar solo los tests (`npm run check`), no es necesario configurar ni levantar MySQL.

Variables de `api/.env`:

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
| `COOPERATIVA_TOKENS` | `""` | Tokens Bearer por cooperativa (`token:cooperativaId`, separados por coma) |

Variables de `web/.env`:

| Variable | Default | Descripción |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3001` | URL base del backend |

### 4. Instalar dependencias y levantar en desarrollo

En una terminal (Backend en `http://localhost:3001`):

```bash
cd api
npm ci
npm run dev
```

En otra terminal (Frontend en `http://localhost:5173`):

```bash
cd web
npm ci
npm run dev
```

## Scripts disponibles

Ejecutar dentro de `api/` o `web/`:

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga automática |
| `npm run build` | Compilación de producción |
| `npm run typecheck` | Verificación de tipos TypeScript (`strict: true`) |
| `npm run lint` | Análisis estático con ESLint |
| `npm test` | Suite de tests con Vitest (Supertest en `api/`, Testing Library en `web/`) |
| `npm run check` | Ejecuta `typecheck`, `lint` y `test` en secuencia |
| `npm run format:check` | Verifica formato con Prettier |

En `api/` también está disponible:

| Comando | Descripción |
| --- | --- |
| `npm run test:coverage` | Reporte de cobertura con `@vitest/coverage-v8` |

## Documentación técnica

- **Contrato OpenAPI 3.1:** [`docs/openapi.yaml`](docs/openapi.yaml)
- **API de catálogo (`GET /productos`):** [`docs/api-catalogo.md`](docs/api-catalogo.md)
- **Diseño de API de pedidos (`/pedidos`):** [`docs/api-pedidos.md`](docs/api-pedidos.md)
- **Frontend catálogo:** [`docs/web-catalogo.md`](docs/web-catalogo.md)
- **Historial de cambios:** [`CHANGELOG.md`](CHANGELOG.md)
- **Guía para asistentes de IA:** [`AGENTS.md`](AGENTS.md)
