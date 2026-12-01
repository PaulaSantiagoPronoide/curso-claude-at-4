---
description: Implementa una issue de GitHub siguiendo su plan y deja la PR preparada para revisión
argument-hint: <número de la issue>
allowed-tools: Bash(gh issue view:*), Bash(gh pr create:*), Bash(gh pr view:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*), Bash(git checkout:*), Bash(git switch:*), Bash(git worktree:*), Bash(git merge:*), Bash(git rebase:*), Bash(git add:*), Bash(git commit:*), Bash(git push:*), Bash(npm test:*), Bash(npm run build:*)
---

## Contexto

- Número de issue indicado por el usuario: $ARGUMENTS
- Issue (título, cuerpo, etiquetas y comentarios): !`gh issue view $ARGUMENTS --comments`
- Rama actual: !`git branch --show-current`
- Estado: !`git status --short`

## Tarea

Implementa la issue **#$ARGUMENTS** siguiendo el plan que está comentado en ella y deja la PR lista para que la revisen.

### Pasos

1. Si `$ARGUMENTS` está vacío o no es un número, pide el número de la issue y detente.
2. Si `gh issue view` falló (no existe, sin acceso o `gh` sin autenticar), díselo al usuario y detente.
3. **Comprueba que hay plan.** Busca entre los comentarios de la issue uno que empiece por `## Plan de implementación`.
   - **Si no existe, NO implementes nada.** Indica al usuario que la issue aún no tiene plan y que primero debe planificarla con `/planificar-issue $ARGUMENTS`. Detente aquí.
   - Si hay varios, usa el más reciente.
4. Si el árbol de trabajo tiene cambios sin commitear que no son de esta tarea, avisa al usuario y pregunta con `AskUserQuestion` cómo proceder antes de continuar.
5. **Prepara el worktree principal.** Todo el trabajo se hace en `git worktree`, nunca en el directorio de trabajo original ni sobre `main`.
   - Crea una rama desde `main` actualizada con el nombre `issue-$ARGUMENTS-<slug-corto-del-título>` (si ya existe, reutilízala).
   - Crea el **worktree principal** en `.claude/worktrees/issue-$ARGUMENTS` con `git worktree add .claude/worktrees/issue-$ARGUMENTS <rama>` (si ya existe, reutilízalo). Ejecuta `npm install` en él si hace falta.
   - Este worktree es el único desde el que se integra el código, se verifica todo y se genera la PR.
6. **Reparte el trabajo.** Analiza el plan y decide si se divide en partes independientes (por ejemplo API y cada frontend).
   - El plan ya viene dividido en `### Tareas por aplicación`: asigna **un agente por aplicación** afectada y respeta `### Orden de ejecución` (lanza en paralelo las independientes; espera a las que sean prerrequisito, como la API o `web-shared`).
   - Si basta un solo agente, implementa directamente en el worktree principal.
   - Si varios agentes van a trabajar en la misma issue, **cada agente tiene su propio worktree** (`.claude/worktrees/issue-$ARGUMENTS-<parte>`) con su propia rama (`issue-$ARGUMENTS-<parte>`) creada desde la rama principal de la issue. Los agentes nunca comparten worktree ni editan el worktree principal.
   - Asigna a cada agente un conjunto de ficheros/responsabilidades sin solapes, para minimizar conflictos. Cada agente commitea en su rama.
7. Implementa el plan paso a paso, respetando las convenciones de `CLAUDE.md` (estilo de arquitectura de cada contexto, imports `.js`, patrón de store en frontends, etc.). Si durante la implementación el plan resulta inviable o incompleto, detente y consúltalo con el usuario en lugar de desviarte en silencio.
8. **Integra en el worktree principal.** Cuando los agentes terminen, fusiona sus ramas en la rama principal de la issue desde el worktree principal (`git merge <rama-parte>`), resolviendo allí los conflictos. Revisa que el resultado conjunto es coherente con el plan.
9. Añade o actualiza los tests indicados en el plan y verifica **en el worktree principal, con todo el código integrado**:
   - API: `npm test`
   - Frontends tocados: `npm run build -w @resttek/web-<nombre>`
   Si algo falla, corrígelo; no abras la PR con tests o build en rojo.
10. Haz los commits siguiendo Conventional Commits (mismas reglas que `/commit`), con el pie `Refs: #$ARGUMENTS`. Pide confirmación del mensaje con `AskUserQuestion` antes de commitear.
11. Desde el worktree principal, sube la rama con `git push -u origin <rama>` y crea la PR con `gh pr create`:
   - Título en formato Conventional Commits.
   - Cuerpo en español con: resumen de los cambios, cómo probarlos, tests ejecutados y `Closes #$ARGUMENTS`.
   - Por defecto, créala como **borrador** (`--draft`) salvo que el usuario pida lo contrario, para que quede preparada para su revisión.
12. Limpia los worktrees de los agentes (`git worktree remove`) una vez integrados; conserva el principal hasta que la PR se haya fusionado.
13. Muestra al usuario la URL de la PR y un resumen de lo implementado, de lo verificado y de cualquier desviación del plan.

No hagas `git push --force`, no borres ramas ni worktrees con trabajo sin integrar, no modifiques commits ya existentes ni fusiones la PR.
