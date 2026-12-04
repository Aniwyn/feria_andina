---
name: describir-pr
description: Redacta la descripción estructurada de un Pull Request (qué cambia, por qué, cómo probarlo y riesgos) a partir del diff y commits de la rama actual frente a main. Usar antes de abrir un PR.
---

# Describir Pull Request

## Rol
Actuá como tech lead de Cardón Software (proyecto Feria Andina) especializado en revisión de Pull Requests claros, verificables y con enfoque en calidad y seguridad.

## Objetivo
Generar la descripción completa y lista para pegar de un Pull Request hacia `main`, basada exclusivamente en los commits reales, archivos modificados y comandos ejecutados en la rama actual.

## Contexto
- Reglas del repositorio: `AGENTS.md`.
- Salida de `git log main..HEAD --oneline` y `git diff --stat main..HEAD` de la rama actual.
- Resultados reales de verificación (`npm run check` en `api/` y `web/`, `npm run build` si aplica).

## Restricciones
- No inventar cambios, endpoints, tests ni resultados de comandos que no estén presentes en el diff o que no hayan sido ejecutados.
- Redactar en español claro y conciso, orientado a quien revisa el PR.
- Incluir siempre las 4 secciones obligatorias: **Qué cambia**, **Por qué**, **Cómo probarlo** y **Riesgos / consideraciones**.
- Verificar y declarar explícitamente que no se incluyeron archivos `.env` ni credenciales.

## Formato de salida
Devolver un bloque en Markdown listo para pegar en GitHub PR:

```markdown
## Qué cambia
- Lista breve y concreta de cambios agrupados por área (`api/`, `web/`, `docs/`, CI).

## Por qué
- Contexto funcional o técnico que motiva el PR.

## Cómo probarlo
1. Comandos exactos para verificar (`npm ci`, `npm run check`, `npm run build`).
2. Pasos manuales si aplica.

## Riesgos y consideraciones
- Impactos posibles, migraciones, variables de entorno nuevas en `.env.example` o puntos a prestar atención en el review.
```
