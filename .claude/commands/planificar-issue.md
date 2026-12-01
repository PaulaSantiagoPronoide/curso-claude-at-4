---
description: Planifica una issue de GitHub y deja el plan como comentario en la propia issue
argument-hint: <número de la issue>
allowed-tools: Bash(gh issue view:*), Bash(gh issue comment:*), Bash(gh issue list:*), Bash(git log:*), Bash(git status:*)
---

## Contexto

- Número de issue indicado por el usuario: $ARGUMENTS
- Issue (título, cuerpo, etiquetas y comentarios): !`gh issue view $ARGUMENTS --comments`

## Tarea

Planifica la issue **#$ARGUMENTS** y deja el plan como comentario en esa misma issue. **No implementes nada ni modifiques código.**

### Pasos

1. Si `$ARGUMENTS` está vacío o no es un número, pide al usuario el número de la issue y detente.
2. Si `gh issue view` falló (la issue no existe, no hay acceso o `gh` no está autenticado), díselo al usuario y detente.
3. Revisa los comentarios de la issue: si ya existe un plan (comentario que empieza por `## Plan de implementación`), muéstraselo al usuario y pregúntale con `AskUserQuestion` si quiere reemplazarlo con un plan nuevo o dejarlo como está.
4. Lee `CLAUDE.md` y `docs/` y explora el código afectado. Ten en cuenta que la API tiene dos estilos de arquitectura (hexagonal en `employee`, por capas en el resto) y que cada frontend sigue su propio patrón.
5. Redacta el plan en español con este formato exacto (la primera línea es el marcador que usa `/implementar-issue` para detectarlo):

   ```markdown
   ## Plan de implementación

   ### Resumen
   <qué se va a hacer y por qué, en 2-3 líneas>

   ### Orden de ejecución
   - <qué se puede hacer en paralelo y qué depende de qué; p. ej. "API primero (define el contrato); los frontends pueden ir en paralelo a partir de él", o "Todas las aplicaciones son independientes">

   ### Contrato entre aplicaciones
   - <endpoints, payloads, nombres de campos (camelCase) y códigos de error que comparten API y frontends; "No aplica" si solo se toca una aplicación>

   ### Tareas por aplicación

   #### API (`packages/api`)
   - [ ] Tarea 1 — ficheros a crear o modificar (`ruta/al/fichero`) y qué cambia
   - [ ] Tests (Vitest junto al código)

   #### web-admin (`packages/web-admin`)
   - [ ] ...

   #### web-empleados (`packages/web-empleados`)
   - [ ] ...

   #### web-clientes (`packages/web-clientes`)
   - [ ] ...

   #### web-shared (`packages/web-shared`)
   - [ ] ...

   ### Riesgos y dudas
   - <puntos abiertos, o "Ninguno">
   ```

   Reglas del plan:
   - Incluye solo las secciones de aplicaciones afectadas; omite las demás.
   - Cada aplicación debe poder implementarla un agente por su cuenta, en su propio worktree, sin editar ficheros de otra. Si una tarea toca varias aplicaciones, divídela y reparte los ficheros sin solapes.
   - Si `web-shared` cambia, indícalo como tarea previa en "Orden de ejecución", porque los demás frontends la consumen.
   - Cada tarea debe ser autosuficiente (ficheros, comportamiento esperado y tests), de modo que `/implementar-issue` pueda asignarla a un agente sin más contexto.

6. Muestra el plan al usuario y pídele su visto bueno con `AskUserQuestion`. Si pide cambios, ajusta el plan y vuelve a preguntar.
7. Con el ok, publícalo con `gh issue comment $ARGUMENTS --body-file <fichero>`. Escribe el cuerpo en un fichero temporal del scratchpad en lugar de pasarlo inline, para evitar problemas de escapado.
8. Indica al usuario la URL del comentario y que ya puede ejecutar `/implementar-issue $ARGUMENTS`.
