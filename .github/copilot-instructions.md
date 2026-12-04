# Instrucciones para GitHub Copilot — Feria Andina (Cardón Software)

Estas instrucciones resumen las reglas compartidas de `AGENTS.md` para trabajar en **Feria Andina**. Ante cualquier duda, `AGENTS.md` es la referencia principal del repositorio.

## Estructura y stack
- Monorepo con dos aplicaciones en **TypeScript (`strict: true`)**:
  - `web/`: React + Vite + TypeScript, `npm`, Vitest + Testing Library, ESLint + Prettier.
  - `api/`: Node.js (LTS) + Express + TypeScript, validación con Zod, Vitest + Supertest, ESLint + Prettier.

## Comandos principales (ejecutar en `web/` o `api/`)
- Instalación: `npm install`
- Desarrollo: `npm run dev`
- Build: `npm run build`
- Verificación de tipos: `npm run typecheck`
- Linter: `npm run lint`
- Tests: `npm test`

## Convenciones
- **Idioma:** inglés técnico consistente para símbolos/rutas (o español consistente dentro del mismo módulo); español para textos de UI, comentarios explicativos y documentación.
- **Tipado:** no usar `any`; ante tipos desconocidos, usar `unknown` y validarlos explícitamente.
- **Arquitectura:** en `api/`, separar `routes`, `controllers`, `services` y `repositories`/`models`; en `web/`, separar componentes, hooks, servicios de API y tipos.
- **Errores y entorno:** respuestas de error JSON consistentes con códigos HTTP apropiados; sin `catch` vacíos; toda variable de entorno nueva debe documentarse en `.env.example` (sin valores reales) y validarse al iniciar.
- **Tests y Git:** acompañar cada feature o fix con tests relevantes; usar ramas `feat/`, `fix/`, `chore/`, `docs/` y Conventional Commits pequeños y enfocados.

## Límites obligatorios
- No commitear ni hardcodear secretos, tokens, contraseñas, API keys ni archivos `.env` reales.
- No quitar `.env` ni `node_modules/` de `.gitignore`.
- No agregar dependencias de `npm` sin justificarlas y confirmar con el equipo.
- No desactivar reglas de ESLint/TypeScript (`@ts-ignore`, `@ts-nocheck`, `as any`) ni saltear tests (`test.skip`).
- No refactorizar ni borrar archivos fuera del alcance de la tarea solicitada.
