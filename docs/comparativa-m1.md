# Comparativa M1 · calcularTotal

## Herramientas usadas
- Herramienta A: **Antigravity** (rama `feat/antigravity`, commit `43bc3de`)
- Herramienta B: **Claude Code** (rama `feat/claude-code`, commits `54c0028` y `5ecba57`)

## Prompt exacto utilizado en ambas herramientas

```text
Creá la función calcularTotal(items) en web/src/carrito/calcularTotal.ts.
Cada item tiene { precio: number; cantidad: number; descuento?: number }, donde descuento va de 0 a 1.
Devolvé el total redondeado a 2 decimales.
Si alguna cantidad es negativa, lanzá un Error con el mensaje "Cantidad inválida".
Agregá tests con Vitest para: carrito vacío, un producto con descuento y cantidad negativa.
```

## Comparación
| Criterio | Antigravity | Claude Code |
|---|---|---|
| Tiempo hasta una versión aceptable | ~1–2 min (similar) | ~1–2 min (similar, incluyendo el setup inicial de `web/`) |
| Correcciones necesarias | Ninguna en el chat; primera versión aceptable | Sí, requirió correcciones durante la sesión antes de quedar lista para commit |
| Tests (¿pasan? ¿cubren casos borde?) | 4 tests (`6 expect`): carrito vacío, producto con descuento y redondeo, múltiples productos con/sin descuento y cantidad negativa (único y en lista). **No ejecutables en la rama aislada** porque no creó `web/package.json` ni instaló Vitest. | 3 tests (`3 expect`): carrito vacío, producto con descuento y redondeo, y cantidad negativa en lista. **Pasan todos** (`npm test`: 3/3 en 8 ms), junto con `typecheck`, `lint` y `build`. No incluye un caso de múltiples productos combinando ítems con y sin descuento. |
| Fidelidad a AGENTS.md | **Muy alta en alcance y límites:** respetó *cambios mínimos* y *NO agregar dependencias nuevas sin confirmación*, usó TypeScript estricto sin `any`, español en mensajes/comentarios y Conventional Commits. Al no existir `web/package.json`, no pudo ejecutar `typecheck`, `lint` ni `test`. | **Muy alta en stack y verificación:** configuró exactamente el stack de `AGENTS.md` (React + Vite + TS strict + Vitest + ESLint + Prettier), separó setup y feature en dos commits semánticos y dejó todos los comandos verificables. Como tensión con `AGENTS.md`, agregó dependencias y archivos de scaffolding en `web/` fuera del alcance estricto de la función. |

## Evidencia (fragmentos y resultados de verificación)

### Implementación en `feat/antigravity` (`43bc3de`)
```ts
// web/src/carrito/calcularTotal.ts
export function calcularTotal(items: readonly ItemCarrito[]): number {
  let total = 0;

  for (const item of items) {
    if (item.cantidad < 0) {
      throw new Error('Cantidad inválida');
    }

    const descuento = item.descuento ?? 0;
    total += item.precio * item.cantidad * (1 - descuento);
  }

  return Math.round((total + Number.EPSILON) * 100) / 100;
}
```
- Archivos en la rama: solo `web/src/carrito/calcularTotal.ts` (24 líneas) y `web/src/carrito/calcularTotal.test.ts` (39 líneas, 4 `it` / 6 `expect`).
- Estado de ejecución en la rama aislada: sin `web/package.json`, por lo que `npm test` / `typecheck` / `lint` no se pueden correr sin inicializar `web/`.

### Implementación en `feat/claude-code` (`54c0028` + `5ecba57`)
```ts
// web/src/carrito/calcularTotal.ts
export function calcularTotal(items: readonly ItemCarrito[]): number {
  const total = items.reduce((acumulado, item) => {
    if (item.cantidad < 0) {
      throw new Error('Cantidad inválida');
    }

    const descuento = item.descuento ?? 0;
    return acumulado + item.precio * item.cantidad * (1 - descuento);
  }, 0);

  return redondearADosDecimales(total);
}

function redondearADosDecimales(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}
```
- Resultado real de verificaciones ejecutadas en `web/` sobre `feat/claude-code`:
```text
> vitest run
 ✓ src/carrito/calcularTotal.test.ts (3 tests) 8ms
 Test Files  1 passed (1)
      Tests  3 passed (3)

> tsc -b         -> exit code 0 (sin errores)
> eslint .       -> exit code 0 (sin errores)
> vite build     -> built in 148ms (exit code 0)
```

## Qué acepté, qué corregí y por qué

- **En `feat/antigravity` (aceptado sin correcciones en la implementación):**
  - Acepté `web/src/carrito/calcularTotal.ts` porque es directo, legible, tipado con `readonly ItemCarrito[]` (sin `any`), compensa el redondeo de punto flotante con `Number.EPSILON` y lanza `Error('Cantidad inválida')` ante cantidades negativas.
  - Acepté la suite de tests (`calcularTotal.test.ts`) porque además de los 3 casos pedidos en el prompt sumó un escenario realista de múltiples productos con y sin descuento.
  - **Motivo de revisión pendiente antes de mergear:** requiere que `web/` tenga configurado el proyecto base (`package.json`, `tsconfig.json`, Vitest) para ejecutar los checks automáticamente.

- **En `feat/claude-code` (aceptado tras correcciones):**
  - Requirió ajustes durante la sesión para alinear la entrega con el repositorio y las reglas de `AGENTS.md` (separar el setup de `web/` en un commit `chore:` y la funcionalidad en un commit `feat:`, y revisar las dependencias agregadas).
  - Acepté la implementación final por su claridad (JSDoc explicando que `descuento` va de `0` a `1` y helper `redondearADosDecimales`) y porque todos los checks (`npm test`, `typecheck`, `lint`, `build`) pasaron sin errores.
  - **Mejora pendiente:** incorporar un test de múltiples ítems mezclando productos con y sin descuento, como hizo Antigravity.

## Un caso borde que el prompt no contemplaba

Aunque el prompt aclara que *"descuento va de 0 a 1"*, ninguna de las dos implementaciones valida en tiempo de ejecución **descuentos fuera del rango `[0, 1]`**, ni **precios negativos** ni valores no finitos (`NaN`, `Infinity`):

- Si quien consume `calcularTotal` pasa `descuento: 20` pensando en porcentaje (`20 %`) en lugar de proporción (`0.2`), la fórmula `precio * cantidad * (1 - descuento)` multiplica por `-19` y devuelve un **total negativo** en lugar de lanzar un error.
- Un `descuento` negativo (por ejemplo `-0.1`) aplica un recargo silencioso.
- Un `precio < 0` o un valor `NaN` / `Infinity` en `precio`, `cantidad` o `descuento` tampoco es rechazado.

Para una versión productiva de **Feria Andina**, convendría validar:
- `Number.isFinite(item.precio)` y `item.precio >= 0`
- `Number.isFinite(item.cantidad)` y `item.cantidad >= 0` (y definir si se permiten cantidades decimales, por ejemplo productos por peso, o solo enteros)
- `item.descuento === undefined || (Number.isFinite(item.descuento) && item.descuento >= 0 && item.descuento <= 1)`

## Para qué tarea usaría cada herramienta

- **Antigravity:** ideal para **features acotadas, funciones de dominio y cambios puntuales en repositorios ya configurados**, donde es prioritario respetar estrictamente el alcance mínimo, no instalar dependencias sin confirmación y obtener buena cobertura de tests desde el primer intento.
- **Claude Code:** ideal para **scaffolding inicial, configuración de tooling y tareas end-to-end que requieren dejar todo el pipeline verificable** (`typecheck`, `lint`, `test`, `build`), siempre revisando con criterio el alcance y las dependencias que propone sumar.
