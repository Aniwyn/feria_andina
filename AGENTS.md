# AGENTS.md — Feria Andina (Cardón Software)

Este archivo define las reglas de trabajo, el stack, los comandos y los límites que **cualquier asistente de IA** debe respetar al colaborar en el repositorio de **Feria Andina**.

---

## 1. Contexto del proyecto

**Feria Andina** es una aplicación web desarrollada por **Cardón Software**. El repositorio está organizado como un monorepo liviano con dos carpetas principales:

```text
.
├── web/        # Aplicación frontend (React + Vite + TypeScript)
├── api/        # API backend (Node.js + Express + TypeScript)
├── AGENTS.md   # Reglas compartidas para asistentes de IA
└── .gitignore
```

---

## 2. Stack técnico

- **Lenguaje principal:** TypeScript (modo `strict: true` en todo el proyecto).
- **Frontend (`web/`):**
  - React + Vite + TypeScript.
  - Gestión de paquetes: `npm`.
  - Testing: Vitest + Testing Library.
  - Calidad de código: ESLint + Prettier.
- **Backend (`api/`):**
  - Node.js (LTS) + Express + TypeScript.
  - Validación de entradas: Zod (u otra librería acordada en el equipo, sin validación manual ad-hoc cuando exista esquema).
  - Testing: Vitest + Supertest.
  - Calidad de código: ESLint + Prettier.

---

## 3. Comandos principales

> Ejecutar los comandos dentro de la carpeta correspondiente (`web/` o `api/`), salvo que exista un script equivalente en la raíz.

### Frontend (`web/`)

| Acción | Comando |
| --- | --- |
| Instalar dependencias | `npm install` |
| Servidor de desarrollo | `npm run dev` |
| Build de producción | `npm run build` |
| Verificación de tipos | `npm run typecheck` |
| Linter | `npm run lint` |
| Tests | `npm test` |

### Backend (`api/`)

| Acción | Comando |
| --- | --- |
| Instalar dependencias | `npm install` |
| Servidor de desarrollo | `npm run dev` |
| Build de producción | `npm run build` |
| Verificación de tipos | `npm run typecheck` |
| Linter | `npm run lint` |
| Tests | `npm test` |

---

## 4. Convenciones de código y trabajo

### Código y arquitectura
- **Idioma:**
  - Código (identificadores, nombres de archivos, rutas de API y tipos): **inglés** o **español consistente** dentro del mismo módulo (preferir inglés técnico para símbolos/rutas y español para textos visibles al usuario y documentación del equipo).
  - Documentación, mensajes de UI y comentarios explicativos: **español**.
- **TypeScript estricto:** evitar `any`. Si el tipo es desconocido, usar `unknown` y validarlo explícitamente.
- **Separación de responsabilidades:**
  - En `api/`: separar rutas (`routes`), controladores (`controllers`), lógica de negocio (`services`) y acceso a datos/modelos (`repositories` o `models`). No mezclar lógica de negocio directamente en los handlers de Express.
  - En `web/`: separar componentes de UI, hooks, servicios de consumo de API y tipos compartidos.
- **Manejo de errores:**
  - En `api/`, responder con códigos HTTP apropiados y un formato de error JSON consistente.
  - No silenciar errores con `catch` vacíos.
- **Variables de entorno:**
  - Toda variable de entorno nueva debe documentarse en `.env.example` (sin valores reales) y validarse al iniciar la aplicación.
- **Tests:**
  - Toda nueva funcionalidad o corrección de bug debe incluir o actualizar tests unitarios/integración relevantes.

### Git y commits
- **Ramas:** usar nombres descriptivos como `feat/<descripcion>`, `fix/<descripcion>`, `chore/<descripcion>`, `docs/<descripcion>`.
- **Commits:** seguir Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`), con mensajes claros y concisos.
- **Alcance:** mantener commits y PRs pequeños y enfocados en una sola tarea.

---

## 5. Flujo de trabajo esperado para asistentes de IA

1. **Leer antes de escribir:** inspeccionar la estructura actual, los tipos y los archivos relacionados antes de proponer o aplicar cambios.
2. **Cambios mínimos y verificables:** modificar únicamente lo necesario para cumplir el objetivo solicitado.
3. **Verificar antes de dar por terminado:** ejecutar `typecheck`, `lint` y `test` cuando estén disponibles, y reportar explícitamente qué se ejecutó y qué no.
4. **Explicar decisiones y supuestos:** si falta una definición funcional o técnica, preguntar o declarar explícitamente el supuesto tomado.

---

## 6. Lo que la IA NO debe hacer

- **NO** subir, commitear ni hardcodear secretos, tokens, contraseñas, API keys ni archivos `.env` reales.
- **NO** modificar `.gitignore` para exponer archivos sensibles ni eliminar las exclusiones de `.env` o `node_modules/`.
- **NO** hacer `git push --force`, reescribir historial publicado ni trabajar directamente con cambios destructivos en `main` sin autorización explícita.
- **NO** agregar dependencias nuevas (librerías de `npm`) sin justificar por qué son necesarias y sin confirmación del equipo.
- **NO** desactivar reglas de ESLint, TypeScript (`@ts-ignore`, `@ts-nocheck`, `as any`) ni saltear tests (`test.skip`) para "hacer pasar" una verificación.
- **NO** inventar endpoints, campos de base de datos, variables de entorno ni resultados de comandos que no hayan sido ejecutados.
- **NO** refactorizar código fuera del alcance de la tarea pedida.
- **NO** eliminar archivos o carpetas existentes del proyecto sin confirmación explícita.
