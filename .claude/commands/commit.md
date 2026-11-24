---
description: Crea un commit siguiendo la especificación Conventional Commits
argument-hint: [contexto opcional sobre el cambio]
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*)
---

## Contexto

- Estado actual: !`git status --short`
- Cambios en staging: !`git diff --cached`
- Cambios sin stage: !`git diff`
- Últimos commits (para seguir el estilo del repo): !`git log --oneline -10`

## Tarea

Crea un único commit que siga la especificación [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/).

Contexto adicional del usuario (puede estar vacío): $ARGUMENTS

### Formato

```
<tipo>[ámbito opcional][!]: <descripción>

[cuerpo opcional]

[pie(s) opcional(es)]
```

### Tipos permitidos

- `feat`: nueva funcionalidad (SemVer MINOR)
- `fix`: corrección de un bug (SemVer PATCH)
- `docs`: solo documentación
- `style`: formato, espacios, punto y coma; sin cambio de lógica
- `refactor`: cambio de código que no corrige un bug ni añade funcionalidad
- `perf`: mejora de rendimiento
- `test`: añadir o corregir tests
- `build`: sistema de build o dependencias
- `ci`: configuración de CI
- `chore`: tareas de mantenimiento que no tocan `src` ni tests
- `revert`: revierte un commit anterior

### Reglas

1. El tipo va en minúsculas, seguido de ámbito opcional entre paréntesis (por ejemplo `feat(vendehumos):`), `!` opcional y `: ` obligatorio.
2. La descripción va en imperativo, en minúsculas, sin punto final, y la primera línea no supera los 72 caracteres.
3. El cuerpo, si existe, se separa con una línea en blanco y explica el **qué** y el **porqué**, no el cómo.
4. Un cambio incompatible se marca con `!` tras el tipo/ámbito y/o con un pie `BREAKING CHANGE: <descripción>`.
5. Los pies usan el formato `Token: valor` (por ejemplo `Refs: #123`).
6. Si los cambios mezclan varias intenciones, propón dividirlos en commits separados en vez de agruparlos en uno.

### Pasos

1. Analiza el diff y decide el tipo y el ámbito más adecuados. Si no hay nada en staging, añade con `git add` solo los archivos relevantes (nunca archivos con secretos como `.env`).
2. Redacta el mensaje cumpliendo las reglas anteriores.
3. Usa la tool `AskUserQuestion`para preguntarle al usuario si el mensaje le parece correcto. En caso contrario, redacta otro y le vuelves a preguntar. Cuando te dé el ok, sigue con los siguientes pasos.
4. Ejecuta `git commit` con ese mensaje (usa varios `-m` o un heredoc para cuerpo y pies).
5. Muestra el resultado con `git log -1` y resume al usuario qué se commiteó.

No hagas `git push` ni modifiques commits ya existentes.
