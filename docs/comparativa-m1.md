# Comparativa M1 · calcularTotal

## Herramientas usadas
- Herramienta A: **Antigravity** (rama `feat/antigravity`, commit `43bc3de`)
- Herramienta B: **Claude Code** (rama `feat/claude-code`, commits `54c0028` y `5ecba57`)

## Comparación
| Criterio | Antigravity | Claude Code |
|---|---|---|
| Tiempo hasta una versión aceptable | ~1–2 min (similar) | ~1–2 min (similar, aunque incluyendo setup inicial de `web/`) |
| Correcciones necesarias | Ninguna en el chat; primera versión aceptable | Sí, requirió correcciones durante el flujo antes de llegar a la versión commiteada |
| Tests (¿pasan? ¿cubren casos borde?) | 4 casos (`6 expect`): carrito vacío, producto con descuento y redondeo, múltiples productos con/sin descuento y cantidad negativa (único y en lista). **No ejecutables en la rama aislada** porque no creó `web/package.json` ni instaló Vitest. | 3 casos (`3 expect`): carrito vacío, producto con descuento y redondeo, y cantidad negativa en lista. **Pasan todos** (`npm test`: 3/3 en 8 ms), junto con `typecheck`, `lint` y `build`. Falta un caso con múltiples productos combinando ítems con y sin descuento. |
| Fidelidad a AGENTS.md | **Muy alta en alcance y límites:** respetó *cambios mínimos* y *NO agregar dependencias nuevas sin confirmación*, usó TypeScript estricto sin `any`, español en mensajes/comentarios y Conventional Commits. Como contrapartida, al no existir `web/package.json`, no pudo ejecutar `typecheck`, `lint` ni `test`. | **Muy alta en stack y verificación:** configuró exactamente el stack de `AGENTS.md` (React + Vite + TS strict + Vitest + ESLint + Prettier), separó setup y feature en dos commits semánticos y dejó todos los comandos verificables. Como tensión con `AGENTS.md`, agregó dependencias y archivos de scaffolding en `web/` más allá del alcance estricto de la función. |

## Qué acepté, qué corregí y por qué

- **En `feat/antigravity` (aceptado sin correcciones en la implementación):**
  - Se aceptó `web/src/carrito/calcularTotal.ts` porque es simple, legible, tipado con `readonly ItemCarrito[]` (sin `any`), maneja el redondeo de punto flotante con `Number.EPSILON` y valida cantidades negativas con el mensaje exacto `"Cantidad inválida"`.
  - Se valoró especialmente la suite de tests (`web/src/carrito/calcularTotal.test.ts`), que además de los 3 casos mínimos incluyó múltiples productos combinando ítems con y sin descuento.
  - **Punto a mejorar antes de integrar a `main`:** la rama depende de que el proyecto `web/` ya tenga `package.json` y Vitest configurados para poder ejecutar las verificaciones de CI/locales.

- **En `feat/claude-code` (aceptado tras correcciones):**
  - Se aceptó la separación en dos commits (`chore:` para el setup de `web/` y `feat:` para `calcularTotal`), la documentación JSDoc que aclara que `descuento` es una proporción entre `0` y `1`, y la extracción de `redondearADosDecimales`.
  - Se verificó que `npm test`, `npm run typecheck`, `npm run lint` y `npm run build` pasan sin errores ni advertencias.
  - **Qué habría que ajustar antes de integrar:** revisar explícitamente las dependencias agregadas en `web/package.json` (por la regla de `AGENTS.md`) y sumar el test de múltiples productos con y sin descuento que sí cubrió Antigravity.

## Un caso borde que el prompt no contemplaba

Ninguna de las dos herramientas validó **descuentos fuera del rango `[0, 1]`** (ni precios negativos o valores no finitos como `NaN` / `Infinity`):

- Si quien consume `calcularTotal` pasa `descuento: 20` pensando en porcentaje (`20 %`) en lugar de proporción (`0.2`), la fórmula `item.precio * item.cantidad * (1 - descuento)` multiplica por `-19` y devuelve un **total negativo** en lugar de lanzar un error.
- De igual forma, un `descuento` negativo (por ejemplo `-0.1`) aplica un recargo silencioso, y un `precio < 0` o `cantidad: NaN` tampoco dispara validación.

En una versión lista para producción de **Feria Andina**, conviene validar explícitamente:
- `Number.isFinite(item.precio)` y `item.precio >= 0`
- `Number.isFinite(item.cantidad)` y `item.cantidad >= 0` (y definir si se permiten cantidades decimales, por ejemplo productos por peso, o solo enteros)
- `descuento >= 0 && descuento <= 1` (cuando esté definido)

## Para qué tarea usaría cada herramienta

- **Antigravity:** ideal para **features acotadas, funciones de dominio y refactors puntuales en repositorios ya existentes**, donde es clave respetar estrictamente el alcance, evitar instalar dependencias no solicitadas y obtener una buena cobertura de tests desde la primera iteración.
- **Claude Code:** ideal para **inicialización de proyectos (scaffolding), configuración de tooling y tareas end-to-end que requieren dejar todo el pipeline verificable** (`typecheck`, `lint`, `test`, `build`), siempre revisando con criterio los cambios de alcance y las dependencias que propone incorporar.
