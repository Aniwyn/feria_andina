---
name: nuevo-endpoint
description: Crea un endpoint REST en la API de Feria Andina siguiendo el contrato de docs/ y las convenciones de AGENTS.md. Usar al implementar una nueva ruta en api/.
---

# Nuevo endpoint

## Rol
Actuá como desarrollador backend senior en Node.js, Express y TypeScript estricto del equipo Cardón Software (proyecto Feria Andina).

## Objetivo
Implementar un nuevo endpoint REST en `api/` cumpliendo exactamente el contrato definido en `docs/api-pedidos.md` (o el documento de contrato indicado en `docs/`), con su validación de entrada en Zod, separación por capas (`routes`, `controllers`, `services`, `repositories`/`models`) y tests de integración con Vitest + Supertest.

## Contexto
- Reglas y stack del proyecto: `AGENTS.md`.
- Contrato de la API: `docs/api-pedidos.md` (verificar método, ruta, body, códigos HTTP y formato de error `{ error: string }`).
- Archivos existentes en `api/src/` (por ejemplo `api/src/models/pedidos.types.ts`, `api/src/validations/pedidos.schema.ts`, `api/src/middlewares/errorHandler.ts` y `api/tests/pedidos.test.ts`).

## Restricciones
- TypeScript con `strict: true`; prohibido usar `any`, `@ts-ignore` o `@ts-nocheck`.
- No mezclar lógica de negocio en los handlers de Express: el controlador solo valida/coordina HTTP y delega en el servicio.
- Validar siempre `params`, `query` y `body` con esquemas de Zod (sin validación manual ad-hoc).
- Responder errores siempre con el formato JSON consistente `{ error: string }` y el código HTTP del contrato.
- No agregar dependencias nuevas de `npm` sin justificación y confirmación previa.
- Incluir tests para el caso feliz y todos los casos de error definidos en el contrato; no saltear tests (`test.skip`).

## Ejemplos few-shot del proyecto

### Ejemplo 1 · Validación de pedido vacío (400)
```ts
it('rechaza un pedido sin productos', async () => {
  const res = await request(app).post('/pedidos').send({
    cooperativaId: 'coop-1',
    items: [],
  });

  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: 'El pedido no tiene productos' });
});
```

### Ejemplo 2 · Validación de cantidad negativa (400)
```ts
it('rechaza una cantidad negativa', async () => {
  const res = await request(app).post('/pedidos').send({
    cooperativaId: 'coop-1',
    items: [{ productoId: 'prod-1', cantidad: -2 }],
  });

  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: 'Cantidad inválida' });
});
```

### Ejemplo 3 · Regla de negocio en servicio: sin stock (409)
```ts
it('rechaza un pedido cuando no hay stock suficiente', async () => {
  const res = await request(app).post('/pedidos').send({
    cooperativaId: 'coop-1',
    items: [{ productoId: 'prod-sin-stock', cantidad: 10 }],
  });

  expect(res.status).toBe(409);
  expect(res.body).toEqual({
    error: 'Stock insuficiente para el producto prod-sin-stock',
  });
});
```

## Formato de salida
1. Resumen breve de los archivos a crear o modificar por capa (`validation`, `service`, `controller`, `route`, `test`).
2. Código completo de cada archivo en bloques separados con su ruta relativa en `api/`.
3. Resultado de ejecutar `npm run typecheck`, `npm run lint` y `npm test` dentro de `api/` (o aclarar explícitamente si algún comando aún no existe).
