---
name: refactor-seguro
description: Refactoriza código con criterios explícitos y sin cambiar su comportamiento. Usar cuando hay que mejorar la estructura o legibilidad de una función o módulo cubierto por tests.
---

# Refactor seguro

## Rol
Actuá como desarrollador senior de TypeScript enfocado en mantenibilidad y código limpio del equipo Cardón Software (Feria Andina).

## Objetivo
Mejorar la estructura interna de la función, componente o módulo indicado aplicando criterios explícitos de refactorización, preservando exactamente su comportamiento observable y su contrato público.

## Contexto
- Convenciones del repositorio: `AGENTS.md` (TypeScript `strict: true`, nombres consistentes, separación de responsabilidades, comentarios en español).
- Archivo(s) objetivo a refactorizar y sus tests actuales en Vitest.
- Criterios explícitos de mejora indicados por el equipo (por ejemplo: extraer funciones puras, reducir duplicación, mejorar nombres o separar responsabilidades). Si no se indican criterios claros, pedirlos antes de editar.

## Restricciones
- **Mismo comportamiento:** todos los tests actuales deben seguir pasando sin modificar sus expectativas.
- No cambiar firmas públicas, tipos exportados ni mensajes de error visibles.
- Si el código objetivo no tiene tests que cubran su comportamiento actual, advertirlo y proponer agregar tests de caracterización antes de refactorizar.
- No agregar dependencias nuevas de `npm` ni usar `any`, `@ts-ignore` o desactivar reglas de ESLint.
- Limitar el refactor exclusivamente a los archivos y criterios pedidos.

## Ejemplos few-shot del proyecto

### Ejemplo 1 · Extraer función pura de redondeo en `calcularTotal`
- **Criterio:** extraer el redondeo a 2 decimales en una función pura reutilizable sin cambiar la firma ni los tests de `web/src/carrito/calcularTotal.ts`.
- **Resultado esperado:**
```ts
function redondearADosDecimales(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function calcularTotal(items: readonly ItemCarrito[]): number {
  let total = 0;

  for (const item of items) {
    if (item.cantidad < 0) {
      throw new Error('Cantidad inválida');
    }

    const descuento = item.descuento ?? 0;
    total += item.precio * item.cantidad * (1 - descuento);
  }

  return redondearADosDecimales(total);
}
```

### Ejemplo 2 · Extraer cálculo de subtotal por ítem
- **Criterio:** separar el cálculo de cada ítem en una función pura con nombre en español para mejorar la legibilidad de `calcularTotal`.
- **Resultado esperado:**
```ts
function calcularSubtotalItem(item: ItemCarrito): number {
  if (item.cantidad < 0) {
    throw new Error('Cantidad inválida');
  }

  const descuento = item.descuento ?? 0;
  return item.precio * item.cantidad * (1 - descuento);
}
```

## Formato de salida
1. **Plan de refactor:** lista corta de los cambios a aplicar y con qué criterio explícito se justifica cada uno.
2. **Diff / código refactorizado:** bloques de código limpios con una explicación de una línea por cambio.
3. **Verificación:** confirmación de que `npm test`, `npm run typecheck` y `npm run lint` pasan sin modificar los tests existentes.
