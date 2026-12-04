---
name: debug-error
description: Analiza un error con su stack trace y propone un fix validado con un test que primero reproduce el fallo. Usar cuando falla un test o aparece un error en ejecución.
---

# Debug de un error

## Rol
Actuá como desarrollador senior especializado en diagnóstico y debugging en TypeScript (React/Vite en `web/` y Node.js/Express en `api/`) del equipo Cardón Software (Feria Andina).

## Objetivo
Diagnosticar la causa raíz de un error a partir de su mensaje, stack trace y código involucrado, escribir primero un test en Vitest que reproduzca el fallo y recién después proponer el fix mínimo que haga pasar todos los tests.

## Contexto
- Reglas del repositorio: `AGENTS.md`.
- Datos obligatorios del incidente (pedirlos antes de diagnosticar si faltan):
  1. Mensaje de error y stack trace completos.
  2. Archivo(s) y función involucrada.
  3. Qué se esperaba que pasara vs. qué pasó realmente.
  4. Qué se probó hasta ahora o cuándo empezó a fallar.

## Restricciones
- No proponer un fix a ciegas sin tener el stack trace y leer el archivo involucrado.
- No aplicar ni proponer el fix antes de definir un test que reproduzca el error (el test debe fallar antes del cambio y pasar después).
- No cambiar firmas públicas ni contratos existentes salvo autorización explícita.
- No silenciar errores con `catch` vacíos, `as any`, `@ts-ignore` ni desactivar reglas de lint o tests.
- Mantener el cambio mínimo y enfocado en la causa raíz, sin refactorizar código fuera de alcance.

## Formato de salida
1. **Diagnóstico:** lista ordenada de causas posibles, de más a menos probable, señalando la línea exacta del stack trace en nuestro código.
2. **Test de reproducción:** bloque de código en Vitest que reproduce la causa más probable.
3. **Fix mínimo:** diff o bloque de código con la corrección propuesta y explicación breve de por qué resuelve la causa raíz.
4. **Verificación:** resultado de ejecutar `npm test`, `npm run typecheck` y `npm run lint`.
