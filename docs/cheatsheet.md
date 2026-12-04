# Cheatsheet · Feria Andina (Cardón Software)

Guía de 1 página para cualquier persona que se sume mañana al repositorio.

---

## 1. Los 5 prompts / skills que más usamos

| Skill o prompt | Ubicación | Cuándo usarlo |
| --- | --- | --- |
| `/nuevo-endpoint` | `.agents/skills/nuevo-endpoint/SKILL.md` | Crear o ampliar una ruta REST en `api/` respetando capas, Zod, `{ error }` y tests Supertest. |
| `/debug-error` | `.agents/skills/debug-error/SKILL.md` | Analizar un stack trace: primero escribir un test que reproduzca el fallo y recién después el fix mínimo. |
| `/refactor-seguro` | `.agents/skills/refactor-seguro/SKILL.md` | Mejorar estructura con criterios explícitos sin cambiar firmas ni romper tests existentes. |
| `/describir-pr` | `.agents/skills/describir-pr/SKILL.md` | Redactar la descripción estructurada de un PR (*qué cambia, por qué, cómo probarlo, riesgos*) a partir del diff real. |
| **Prompt de casos borde (antes de testear)** | *(manual M4)* | *"Listá los casos borde de `<regla>` (incluyendo límites). No escribas tests todavía; primero valido qué aplica al MVP."* |

---

## 2. Comandos del proyecto (`npm`)

Ejecutar dentro de `api/` o `web/`:

- **Instalación limpia (CI / clon nuevo):** `npm ci`
- **Desarrollo local:** `npm run dev` (`api/` en `:3001`, `web/` en `:5173`)
- **Verificación completa (`typecheck` + `lint` + `test`):** `npm run check`
- **Build de producción:** `npm run build`
- **Cobertura (`api/`):** `npm run test:coverage`
- **Cargar tablas y datos demo en MySQL (`api/`):** `npm run db:seed`

---

## 3. Reglas clave de `AGENTS.md`

- **TypeScript estricto (`strict: true`):** prohibido `any`, `@ts-ignore`, `@ts-nocheck` y `test.skip`.
- **Arquitectura en `api/`:** separar `routes`, `controllers`, `services`, `repositories`, `validations` (Zod) y `models`; nunca poner SQL ni lógica de negocio en controladores.
- **Arquitectura en `web/`:** estado compartido en Redux Toolkit (`useAppDispatch`, `useAppSelector`), estilos con CSS Modules, keys estables (`producto.id`).
- **Seguridad y entorno:** consultas SQL 100 % parametrizadas (`?`), sin `SELECT *`, validar ownership por `cooperativaId`, nunca commitear `.env` ni credenciales reales, documentar variables nuevas en `.env.example`.
- **Dependencias y Git:** no agregar paquetes `npm` sin justificar ni confirmar; commits chicos con Conventional Commits y `npm run check` en verde antes de pushear.

---

## 4. Errores típicos de la IA en este proyecto y cómo detectarlos

- **Duplicar estado de Redux en `useState` o olvidar `AbortSignal`:** revisar cada componente que dispara thunks (`Catalogo.tsx`); buscar `useState` innecesarios.
- **Inventar reglas fuera del MVP (cupones, envíos, multimoneda) o campos que no coinciden con OpenAPI:** contrastar siempre contra `docs/openapi.yaml` y el brief antes de aprobar.
- **Falsos positivos en code review (ej. decir que `pool.query(sql, params)` en `mysql2` no parametriza):** verificar la documentación del driver antes de aceptar un comentario.
- **Silenciar errores en `errorHandler.ts` o devolver el stack trace al cliente:** confirmar con test que `500` devuelve `{ error: "Error interno del servidor" }` y loguea solo en servidor.
- **Omitir validaciones de dominio en bordes (`descuento` > 1 o < 0, `precio < 0`, `productoId` duplicado, IDOR entre cooperativas):** exigir tests de límites y tests de autorización `401`/`403` antes de mergear.

---

## 5. Cuándo NO conviene usar la IA

- **Decisiones de negocio y alcance del MVP:** qué entra y qué queda fuera (cooperativa única por pedido, pagos, envíos) lo decide el equipo con el cliente.
- **Aprobar PRs, hacer merge a `main` o deployar a producción:** el CI automatiza checks, pero el criterio final de arquitectura y seguridad es humano.
- **Manejo de credenciales o archivos `.env` reales:** nunca pegar tokens, contraseñas ni `.env` en el chat.
- **Tareas determinísticas repetitivas:** usar scripts (`npm run check`, `npm run db:seed`) y GitHub Actions en lugar de pedirle a la IA que ejecute pasos manuales.
