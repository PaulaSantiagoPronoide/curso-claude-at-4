# Informe de auditoría de accesibilidad: `packages/web-admin`

Estándar: WCAG 2.1 / 2.2 nivel AA. Fecha: 2026-12-01. Método: lectura estática de plantillas HTML, CSS y TS, más cálculo real de ratios de contraste (fórmula de luminancia relativa WCAG) con los colores del CSS. No se ha ejecutado la app ni probado con lector de pantalla, así que los comportamientos dinámicos están inferidos del código.

## Alcance y ficheros consumidos de `web-shared`

- Auditado: todo `packages/web-admin/src` (shell, dashboard, restaurantes, platos, ingredientes, empleados, `styles.css`, `index.html`).
- `web-shared` (solo lo que web-admin consume directamente):
  - `packages/web-shared/src/lib/components/login/login.component.{html,css}`: la ruta `/login` de web-admin carga `LoginComponent` (`app.routes.ts:7`). Los hallazgos que lo afectan están marcados **[web-shared]**. Los cambios en web-shared requieren reiniciar el dev server y también afectan a `web-empleados` y `web-clientes`.
  - `web-shared/src/lib/styles/base.css`: es idéntico byte a byte a `web-admin/src/styles.css` (verificado con `diff`). web-admin usa su propio `styles.css` (`angular.json:33`). Si se arregla el design system hay que aplicarlo en ambos ficheros o unificarlos.
- Los iconos `lucide-angular` (v0.577) añaden `aria-hidden="true"` por defecto al `<svg>` (verificado en `node_modules/lucide-angular`). Por tanto los iconos son decorativos y el problema real son los controles que solo contienen un icono y no tienen otro nombre.

## Resumen ejecutivo

Se encontraron **23 hallazgos: 3 Críticos, 10 Altos, 7 Medios y 3 Bajos**. Una parte del trabajo ya está hecha en `dish-form` (etiquetas, resumen de errores, `role="alert"`, `aria-live`, foco visible amarillo, objetivos de 24 px, contraste de errores). Ese componente es la referencia, pero sus arreglos están **en CSS con alcance de componente** (`:host ...`) y no se han llevado al resto. El resto de la app no los tiene.

Los problemas más graves y transversales:

1. El reset global `button { outline: none }` elimina el foco visible en todos los botones; solo `dish-form` lo repone.
2. Hay botones y enlaces solo con icono sin nombre accesible (cerrar sesión, editar/eliminar en tablas, volver en 3 formularios) y un interruptor de disponibilidad sin nombre ni estado.
3. El token `--text-muted` (#5c6378) tiene ratios de 2.5 a 3.2:1 y se usa en cabeceras de tabla, subtítulos, placeholders y navegación. El borde de los inputs tiene 1.19:1.
4. Los formularios de restaurante, ingrediente, empleado y el login no tienen gestión de errores accesible ni indican campos obligatorios.
5. No hay skip link, el título de la página es estático y la navegación lateral no expone el estado expandido.
6. No hay reflow: el sidebar es fijo de 260 px y la altura es `100vh`, sin media queries en el shell.

## Tabla de hallazgos (por severidad)

| ID | Sev. | WCAG | Resumen | Ubicación principal |
|----|------|------|---------|---------------------|
| F01 | Crítica | 2.4.7 Foco visible (AA) | `outline:none` global en botones; foco sin indicador | `styles.css:54-60` |
| F02 | Crítica | 4.1.2 Nombre, función, valor (A); 1.1.1; 2.4.4 | Botones/enlaces solo con icono sin nombre accesible | `shell.component.html:75`, `dish-list ...html:51-56`, `ingredient-list ...html:42-47`, back-links |
| F03 | Crítica | 4.1.2 (A); 1.3.1 | Interruptor "Disponible" sin nombre, rol ni estado | `dish-list.component.html:45-47` |
| F04 | Alta | 1.4.3 Contraste mínimo (AA) | `--text-muted` 2.5-3.2:1; placeholder 2.64:1; red 4.41:1 | `styles.css:13,141-143,182,215` y otros |
| F05 | Alta | 1.4.3 (AA) | `.btn-danger` blanco sobre rojo 3.76:1; `.alert-error` 3.8-4.5:1 | `styles.css:100-103,222-229` |
| F06 | Alta | 1.4.11 Contraste no textual (AA) | Bordes de input/toggle 1.19-1.25:1 | `styles.css:126-133`, `dish-list.css:27-42` |
| F07 | Alta | 3.3.1, 3.3.3 (A/AA); 4.1.3 (AA) | Formularios sin errores asociados ni anunciados | 3 formularios + login |
| F08 | Alta | 3.3.2 (A); 1.3.5 (AA) | Obligatorios sin indicar; faltan `autocomplete` | 3 formularios |
| F09 | Alta | 4.1.2 (A); 1.3.1; 2.4.1 | Sidebar sin `aria-expanded`, `nav` sin nombre, jerarquía de navegación | `shell.component.html:2,8,20` |
| F10 | Alta | 2.4.1 Saltar bloques (A) | No hay skip link | `shell.component.html` |
| F11 | Alta | 2.4.2 Título de página (A) | Título estático "RestTek" en todas las rutas | `index.html:8`, `app.routes.ts` |
| F12 | Alta | 1.4.10 Reflow (AA); 1.4.4 | Sidebar fijo 260 px, sin media queries, `100vh` | `shell.component.css:1-14` |
| F13 | Alta | 4.1.3 Mensajes de estado (AA) | Carga/errores/vacíos sin `role=status/alert` | listados, login, shell |
| F14 | Media | 1.3.1 (A) | Tablas sin `<caption>`/`scope`; `<th>` vacío | 3 tablas con acciones |
| F15 | Media | 1.3.1, 2.4.6 | Salto de encabezados h1 a h3 | dashboards |
| F16 | Media | 2.5.8 Tamaño del objetivo, mínimo (AA, 2.2) | Toggle 40x22 px | `dish-list.css:27-37` |
| F17 | Media | 1.4.1 Uso del color (A) | Stock a 0 solo en rojo/verde | `ingredient-list.html:35` |
| F18 | Media | 1.3.1 (A); 2.4.1 | Login y 404 sin `<main>`; `aside`/`nav` sin etiqueta | `not-found.component.ts`, login |
| F19 | Media | 2.4.3 Orden del foco (A) | Sin gestión de foco al navegar ni tras guardar/eliminar | rutas, `onDelete` |
| F20 | Media | 2.4.7/2.4.11 (AA) | Foco de inputs solo borde 1px + sombra tenue | `styles.css:135-139` |
| F21 | Baja | 3.3.4 / 4.1.3 | `confirm()`/`alert()` nativos para borrar y errores | `dish-list.ts:34-38`, `ingredient-list.ts:34` |
| F22 | Baja | 2.2.2 / 2.3.3 (AAA, buena práctica) | Sin `prefers-reduced-motion` | `styles.css:238-259`, `shell.css:111` |
| F23 | Baja | 1.1.1 / 1.3.1 | Avatar de usuario con inicial redundante; rol sin traducir | `shell.component.html:69-72` |


## Cálculo de contrastes (ratios reales)

Colores de `styles.css:3-26`. Fondos: `--bg-primary` #0c0e14 (body y `main`), `--bg-card` #1a1e2b, `--bg-secondary` #141720 (sidebar).

| Combinación | Ratio | Umbral | Resultado |
|---|---|---|---|
| `--text-muted` #5c6378 sobre bg-primary | 3.23 | 4.5 | Falla |
| `--text-muted` sobre bg-card (cabeceras `th`, `.empty-state`) | 2.78 | 4.5 | Falla |
| `--text-muted` sobre bg-secondary (sidebar) | 2.99 | 4.5 | Falla |
| `--text-muted` sobre hover de fila | 2.45 | 4.5 | Falla |
| placeholder (`--text-muted`) sobre `--bg-input` | 2.64 | 4.5 | Falla (en `dish-form` ya se usa #9aa1b5: 6.44, bien) |
| `--text-secondary` #8b92a8 sobre bg-card / hover / sidebar | 5.36 / 4.74 / 5.77 | 4.5 | Pasa |
| `--text-primary` sobre bg-card | 13.81 | 4.5 | Pasa |
| `--green-light` sobre bg-card / bg-primary | 9.53 / 11.07 | 4.5 | Pasa |
| `.btn-primary` #0c0e14 sobre #22c55e | 8.47 | 4.5 | Pasa |
| `.btn-danger` blanco sobre `--red` #ef4444 | 3.76 | 4.5 | Falla (texto de 13px) |
| `.btn-danger:hover` blanco sobre #dc2626 | 4.83 | 4.5 | Pasa |
| `--red` sobre bg-card (`.stock-zero`) | 4.41 | 4.5 | Falla por poco |
| `.alert-error` (rojo sobre rojo 15%) sobre bg-primary / sobre card | 4.48 / 3.79 | 4.5 | Falla |
| badge verde / badge-muted | 6.90 / 4.62 | 4.5 | Pasa |
| #fca5a5, #f87171, #9aa1b5 sobre card (usados en `dish-form`) | 8.75 / 6.00 / 6.44 | 4.5 | Pasa |
| UI: borde input `#2a2f42` sobre `--bg-input` | 1.19 | 3 | Falla |
| UI: borde card/toggle sobre card | 1.25 | 3 | Falla |
| UI: toggle inactivo (track `--bg-hover`) sobre card | 1.13 | 3 | Falla |
| UI: toggle activo `#22c55e` sobre card | 7.29 | 3 | Pasa |
| UI: foco amarillo #facc15 (`dish-form`) sobre card | 10.84 | 3 | Pasa |

## Detalle de hallazgos

### F01 [Crítica] Foco invisible en botones (2.4.7 Foco visible, AA)
- Evidencia: `styles.css:54-60` define `button { ... outline: none; }` sin sustituto con `:focus-visible`. El selector `.form-control:focus` (`styles.css:135-139`) repone algo solo para inputs. Afectan a `.btn` (los `<button>`), `.nav-item.restaurant-toggle` (`shell.component.html:20`), `.btn-logout` (`:75`), `.toggle-btn` y los botones de borrar de las tablas. Los `<a>` conservan el outline por defecto del navegador (ningún CSS lo anula), así que los enlaces no están afectados. Solo `dish-form.component.css:219-225` define `outline: 3px solid #facc15` y lo hace con selectores `:host` limitados a ese componente.
- Recomendación: eliminar `outline:none` de `button` y definir globalmente en `styles.css` (y `base.css`): `:focus-visible { outline: 3px solid var(--yellow); outline-offset: 2px; }` (10.8:1). Quitar la regla duplicada de `dish-form`. Verificar que `overflow: hidden` de `.sidebar-nav` (`overflow-y:auto`) no recorta el outline (usar `outline-offset: -2px` en los items del sidebar).

### F02 [Crítica] Controles solo con icono sin nombre accesible (4.1.2, 1.1.1, 2.4.4)
- Evidencia (el `<svg>` es `aria-hidden`, por lo que el nombre accesible queda vacío):
  - `shell.component.html:75-77`: `<button class="btn-logout">` solo con icono `log-out`.
  - `dish-list.component.html:51-53` (editar), `:54-56` (eliminar); `ingredient-list.component.html:42-44` y `:45-47`: icono sin texto.
  - Enlaces "volver": `restaurant-form.component.html:4-6`, `ingredient-form.component.html:4-6`, `employee-form.component.html:4-6` (el de `dish-form.component.html:4` sí tiene `aria-label`).
  - `restaurant-list.component.html:49-52` sí tiene texto "Editar", pero sin nombrar el restaurante (ver recomendación).
- Recomendación: añadir `aria-label`: "Cerrar sesión", `'Editar plato ' + d.name`, `'Eliminar plato ' + d.name`, `'Editar ingrediente ' + i.name`, `'Eliminar ingrediente ' + i.name`, "Volver a la lista de ...". Para "Editar" en restaurantes: `aria-label="Editar {{ r.name }}"` (2.4.4/2.5.3: el nombre accesible debe contener el texto visible "Editar").

### F03 [Crítica] Interruptor de disponibilidad sin nombre/rol/estado (4.1.2, 1.3.1)
- Evidencia: `dish-list.component.html:45-47`: `<button class="toggle-btn" [class.active]="d.available"><span class="toggle-dot"></span></button>`. Sin texto, sin `aria-label`, sin `role="switch"` ni `aria-checked`/`aria-pressed`. El estado solo se transmite con color/posición.
- Recomendación: `role="switch" [attr.aria-checked]="d.available" [attr.aria-label]="'Disponible: ' + d.name"` (o `aria-pressed`). Anunciar el resultado del cambio (ver F13). Además el token de contraste del interruptor inactivo se trata en F06.

### F04 [Alta] Texto con contraste insuficiente por `--text-muted` (1.4.3)
- Evidencia (ratios arriba): `styles.css:182` (`table th`, 2.78:1, 12px mayúsculas), `:215` (`.empty-state`), `:141-143` (placeholder 2.64:1), `shell.component.css:80` (etiqueta de sección 10px), `:142` (`nav-loading/nav-empty`), `:148` (`.nav-add`, "Nuevo restaurante"), `:206` (`.user-role`, 11px), `dashboard.component.css:8,44` y `restaurant-dashboard.component.css` análogo, `dish-list.component.css:18` (`.dish-desc`), `.back-link` (`color: var(--text-muted)` en `ingredient-form.css:8` y similares), `[web-shared] login.component.css` (`.login-header p`). `--red` en `.stock-zero` (`ingredient-list.css:17`) es 4.41:1.
- Recomendación: subir `--text-muted` a un valor ≥ 4.5:1 sobre `#1a1e2b` y sobre `#222839` (p. ej. `#9aa1b5`, 6.4:1 sobre card; se usa ya en `dish-form`). Para el rojo de texto usar `#f87171` (6.0:1). Aplicar también en `base.css`. Aumentar el texto de 10-11 px a ≥12 px (recomendado).

### F05 [Alta] Botón de peligro y alerta de error con contraste insuficiente (1.4.3)
- Evidencia: `styles.css:100-103` `.btn-danger` blanco sobre `#ef4444` = 3.76:1 (el botón es `.btn-sm`, 13 px). `styles.css:222-229` `.alert-error`: `--red` sobre fondo rojo 15%: 4.48:1 sobre bg-primary y 3.79:1 si va dentro de `.card` (login, [web-shared]).
- Recomendación: botón danger con fondo `#dc2626` (4.83:1) o texto oscuro; `.alert-error` con color de texto `#fca5a5` (como en `dish-form`) y borde `#f87171`.

### F06 [Alta] Contraste de componentes de interfaz (1.4.11 Contraste no textual, AA)
- Evidencia: borde de `.form-control` `#2a2f42` sobre `#1e2231` = 1.19:1 (`styles.css:126-133`); es el único indicador del límite del campo y no hay otro (el fondo del input vs card tampoco aporta contraste). Toggle inactivo (`dish-list.css:27-37`): track `--bg-hover` sobre card 1.13:1, borde 1.25:1, punto `--text-muted` sobre track 2.45:1; el estado off es casi invisible. `.btn-secondary` borde 1.25:1 (el texto sí identifica el botón; menos crítico).
- Recomendación: borde de campos con ≥3:1 (por ejemplo `#6b7390`: comprobar ≥3:1 sobre `--bg-input`), toggle off con track y punto ≥3:1 contra el fondo adyacente, y no depender solo de color (añadir texto "Sí/No" o icono).

### F07 [Alta] Formularios sin gestión de errores accesible (3.3.1 Identificación de errores, 3.3.3 Sugerencias, 4.1.3)
- Evidencia: `restaurant-form.component.html:11-13`, `ingredient-form.component.html:11-13`, `employee-form.component.html:11-13` y login `[web-shared] login.component.html:9-11` muestran `<div class="alert-error">` sin `role="alert"`, sin foco y sin asociarse al campo. Los `<form>` no tienen `novalidate` (se delega en la validación nativa del navegador, sin mensajes en español controlados ni `aria-invalid`/`aria-describedby`). El patrón correcto (resumen de errores con enlaces, `aria-invalid`, `aria-describedby`, foco al resumen) ya existe en `dish-form.component.html:14-45` y `.ts:149-161`.
- Recomendación: replicar el patrón de `dish-form` (idealmente como componente/directiva compartida) en los otros 3 formularios y en login; añadir `role="alert"` al contenedor de error de servidor.

### F08 [Alta] Campos obligatorios sin indicar y sin `autocomplete` (3.3.2 Etiquetas o instrucciones, 1.3.5 Identificar el propósito de la entrada)
- Evidencia: en `restaurant-form.component.html:19-45`, `ingredient-form.component.html:19,33`, `employee-form.component.html:19-39` los inputs llevan `required` pero la etiqueta no indica obligatoriedad (en `dish-form` se hace con `*` + `aria-required`). Faltan `autocomplete` en nombre (`given-name`/`family-name`), email (`email`), teléfono (`tel`), dirección (`street-address`) y contraseña de nuevo empleado (`new-password`; hoy `type=password` sin atributo, `employee-form.component.html:34`). El login sí tiene `autocomplete` ([web-shared] `login.component.html:24,38`).
- Recomendación: marcar obligatorios con "(obligatorio)" o `*` + leyenda "* campo obligatorio", añadir `aria-required` y los `autocomplete` adecuados (aplicable a datos del propio usuario; para datos de terceros usar `autocomplete="off"` donde proceda).

### F09 [Alta] Navegación lateral: estado y semántica (4.1.2, 1.3.1)
- Evidencia: `shell.component.html:20` el botón que expande el restaurante no tiene `aria-expanded` ni `aria-controls`; el chevron (`:23`) solo es decorativo. El estado expandido solo se refleja con clase CSS/rotación. `routerLinkActive="active"` (`:10,27-45`) no emite `aria-current="page"`. `<nav class="sidebar-nav">` (`:8`) y `<aside>` (`:2`) sin `aria-label`. Los grupos de restaurantes son `div` sin lista (`<ul>/<li>`), por lo que no se anuncia el número de elementos. No existe `<header>` (aceptable por ser un panel, pero la marca `RestTek` no es un enlace a inicio).
- Recomendación: `[attr.aria-expanded]="expandedRestaurantId() === r.id"` y `aria-controls`; `ariaCurrentWhenActive="page"` en cada `routerLinkActive`; `aria-label="Navegación principal"` en `nav`; considerar `<ul>`.

### F10 [Alta] Sin enlace "Saltar al contenido" (2.4.1 Saltar bloques, A)
- Evidencia: `shell.component.html:1-84`: antes de `<main>` (`:81`) hay ~10-20 elementos tabulables en el sidebar (enlaces, un botón por restaurante, sub-enlaces, logout) y no hay skip link; `<main>` no tiene `id` ni `tabindex="-1"`.
- Recomendación: primer elemento del shell `<a class="skip-link" href="#main">Saltar al contenido</a>` visible al recibir foco, con `<main id="main" tabindex="-1">`. Mitigación parcial: existe landmark `main`, pero no basta para usuarios de teclado.

### F11 [Alta] Título de página estático (2.4.2 Titulado de páginas, A)
- Evidencia: `index.html:8` `<title>RestTek</title>`; no hay `title` en ninguna ruta de `app.routes.ts` ni uso del servicio `Title`. Todas las vistas (login, platos, ingredientes, formularios, 404) comparten el mismo título.
- Recomendación: añadir `title: 'Platos - RestTek'` en las rutas (Angular `TitleStrategy`/propiedad `title`) y, para rutas dinámicas, un `TitleStrategy` propio.

### F12 [Alta] Sin reflow ni diseño adaptable en el shell (1.4.10 Reflow, AA; 1.4.4 Cambio de tamaño del texto)
- Evidencia: `shell.component.css:1-14` `.shell { display:flex; height:100vh }`, `.sidebar { width:260px; min-width:260px }`; no hay `@media` en `shell.component.css`, `dashboard` ni listados (solo `dish-form.css:257`). A 320 px CSS (400 % de zoom en 1280 px) el sidebar ocupa >80 % del ancho y `main-content` (padding 28/32) queda ilegible; la tabla usa `overflow-x:auto` (aceptable para tablas). `font-size: 14px` en `html` en px (`styles.css:39`) es redimensionable por zoom pero no respeta el tamaño de fuente del usuario.
- Recomendación: `@media (max-width: 768px)` que apile o convierta el sidebar en menú colapsable (botón con `aria-expanded`), `min-height:100vh`/`100dvh`, y fuente base en `rem`/`100%`.

### F13 [Alta] Estados dinámicos no anunciados (4.1.3 Mensajes de estado, AA)
- Evidencia: spinner `styles.css:231-246` y `<div class="spinner">` (`dish-list.html:11` y análogos) sin `role="status"` ni texto; `alert-error` de listados sin `role="alert"` (`dish-list.html:13`, `ingredient-list.html:13`, `employee-list.html:13`, `restaurant-list.html:13`); `nav-loading`/`nav-empty` (`shell.component.html:52-57`) sin live region; cambio del toggle de disponibilidad (`dish-list.ts:43-53`) sin confirmación audible; botones "Guardando..." (`restaurant-form.html:55`) sin `aria-busy`. `dish-form` sí usa `role="status"`/`aria-live`.
- Recomendación: `<div class="spinner" role="status" aria-label="Cargando"></div>`, `role="alert"` en errores, `aria-live="polite"` para vacíos/cargas y un `statusMessage` global (servicio de anuncios) tras guardar/eliminar/cambiar disponibilidad.

### F14 [Media] Tablas sin descripción ni scopes (1.3.1 Información y relaciones, A)
- Evidencia: `dish-list.html:21-30`, `ingredient-list.html:21-28`, `restaurant-list.html:21-31`, `employee-list.html:21-28`: `<table>` sin `<caption>` ni `aria-label`; `<th>` sin `scope="col"`; la última columna tiene `<th></th>` vacío (`dish-list.html:28`, `ingredient-list.html:27`, `restaurant-list.html:29`), que los lectores anuncian como cabecera vacía.
- Recomendación: `<caption class="sr-only">Listado de platos</caption>`, `scope="col"` en las `th`, y `<th><span class="sr-only">Acciones</span></th>`. Definir `.sr-only` global (hoy solo existe en `dish-form.css:245`).

### F15 [Media] Salto de encabezados (1.3.1, 2.4.6)
- Evidencia: `dashboard.component.html:2,8` y `restaurant-dashboard.component.html:2,8,13,18`: `h1` seguido de `h3` dentro de cada tarjeta sin `h2`. Además `h1` aparece dentro de `main` correctamente, pero el sidebar no tiene encabezados y el `div.nav-section-label` "Mis restaurantes" no es un encabezado.
- Recomendación: usar `h2` en las tarjetas (ajustando CSS `.dash-card h3` -> `h2`).

### F16 [Media] Tamaño de objetivo del interruptor (2.5.8, WCAG 2.2 AA)
- Evidencia: `dish-list.css:27-31` `.toggle-btn` 40 x 22 px (<24 px de alto); en la tabla está a 16 px de padding de las acciones, por lo que la excepción de espaciado es dudosa. Botones `.btn-sm` icono 14 px + padding 6 px = ~28 px: cumplen. `.back-link` (18+8 = 26 px) cumple. `.chip-remove` ya fuerza 28 px.
- Recomendación: `height: 24px` o más (idealmente 28-32 px) y min-width 40 px.

### F17 [Media] Información solo por color (1.4.1 Uso del color, A)
- Evidencia: `ingredient-list.html:35` `<span [class]="i.currentStock <= 0 ? 'stock-zero' : 'stock-ok'">`; cuando el stock es 0 solo cambia el color (rojo frente a verde). El número sí se muestra, pero el estado "sin stock" no se comunica a lectores de pantalla ni a daltónicos. Mismo patrón con el toggle on/off (F03/F06) y los `badge` de rol (`employee-list.html:34`, texto presente, aceptable).
- Recomendación: añadir texto/icono ("Sin stock") visible o `sr-only` además del color.

### F18 [Media] Landmarks incompletos (1.3.1, 2.4.1)
- Evidencia: `not-found.component.ts:9-14` (404) y [web-shared] `login.component.html:1-50` no tienen `<main>`; el h1 de login es "RestTek" y no describe la página ("Iniciar sesión"). `aside` y `nav` sin etiqueta (ver F09).
- Recomendación: envolver en `<main>`, y que el h1 de login sea "Iniciar sesión".

### F19 [Media] Gestión del foco en navegación y acciones (2.4.3 Orden del foco, A; 3.2.x)
- Evidencia: al cambiar de ruta (SPA) el foco se queda en el enlace pulsado del sidebar o se pierde, y no se mueve al `h1`/`main`; no hay anuncio de la nueva vista. Tras `onDelete` (`dish-list.ts:32-41`) la fila desaparece y el foco se pierde en `body`. `dish-form` sí gestiona foco tras añadir/eliminar ingredientes.
- Recomendación: tras `NavigationEnd` enfocar `main` (`tabindex="-1"`) o el `h1`; tras eliminar enfocar el `h1` o la fila siguiente y anunciar "Plato eliminado".

### F20 [Media] Indicador de foco de inputs débil (2.4.7, 2.4.11 y 1.4.11)
- Evidencia: `styles.css:135-139` `.form-control:focus { outline:none; border-color:#4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,.15) }`. El cambio es un borde de 1 px más claro (verde 9.07:1 sobre el fondo del input, pero el cambio frente al estado sin foco, `#2a2f42`, es lo que cuenta) y un halo casi invisible. Cumple a duras penas el contraste, pero no un área de indicador de ≥2 px.
- Recomendación: dejar el outline global de F01 (3 px) y no desactivarlo en `.form-control:focus`.

### F21 [Baja] Diálogos nativos `confirm()`/`alert()` (3.3.4 Prevención de errores, 4.1.3)
- Evidencia: `dish-list.component.ts:34-38,51`, `ingredient-list.component.ts:34,~38`. Los diálogos nativos son accesibles por teclado y los anuncian los lectores, por lo que se consideran conformes para 3.3.4, pero rompen la coherencia visual y no permiten mensajes con contexto (nombre del plato). No hay diálogos propios en web-admin, luego no aplican focus trap/aria-modal.
- Recomendación (opcional): si se sustituyen por un modal propio, usar `<dialog>`/`role="dialog" aria-modal`, focus trap, Escape y devolver el foco; indicar el nombre del elemento en la confirmación.

### F22 [Baja] Animaciones sin `prefers-reduced-motion` (2.3.3 es AAA; buena práctica y 2.2.2)
- Evidencia: no hay `prefers-reduced-motion` en ningún CSS del repositorio. `fade-in` con traslado (`styles.css:252-259`), `slideDown` (`shell.component.css:111,153-162`), `transition: all`, `transform: translateY(-2px)` en `.dash-card:hover`, spinner infinito (`:245`).
- Recomendación: `@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation-duration:.01ms !important; animation-iteration-count:1 !important; transition-duration:.01ms !important; } }`. Mantener el spinner con alternativa textual.

### F23 [Baja] Avatar e información de usuario (1.3.1)
- Evidencia: `shell.component.html:69` `<div class="user-avatar">{{ firstName.charAt(0) }}</div>` se lee como una letra suelta antes del nombre; el rol (`:72`) se muestra en inglés/código interno (`admin`, `camarero`...) con `text-transform: capitalize`.
- Recomendación: `aria-hidden="true"` en el avatar y etiquetar el bloque ("Sesión de ...").

## Aspectos correctos verificados

- `index.html:2` `<html lang="es">`; viewport sin `user-scalable=no`.
- `<main>` presente en el shell; un solo `h1` por vista.
- Todos los `<input>/<select>/<textarea>` tienen `<label for>` coherente con `id` (restaurante, ingrediente, empleado, plato, login).
- Imágenes: logo con `alt="RestTek"` (`shell.component.html:4`, que repite el texto adyacente "RestTek" en `:5`, redundancia menor) y logos de restaurante con `alt=""` decorativo (`restaurant-list.html:38`, correcto porque el nombre está al lado).
- `dish-form` (referencia): `role="alert"`, resumen de errores con foco, `aria-invalid`/`aria-describedby`, `aria-live`, fieldset/legend, foco amarillo, objetivos ≥24 px, contraste de errores.

## Checklist de validación AA tras implementar

- [ ] F01: Tab recorre toda la app y cada control (enlace, botón, toggle, input, select) muestra un indicador de foco de ≥2 px y ≥3:1; el outline no se recorta en el sidebar.
- [ ] F02/F03: ningún botón/enlace queda sin nombre accesible (revisar árbol de accesibilidad en DevTools); el toggle anuncia "interruptor, activado/desactivado".
- [ ] F04/F05: todos los textos ≥4.5:1 (≥3:1 si ≥18.66 px negrita/24 px); verificar con una herramienta (axe/Lighthouse) el estado normal, hover y deshabilitado.
- [ ] F06/F20: bordes de campos, toggle y estados ≥3:1.
- [ ] F07/F08: los 4 formularios validan con mensajes asociados (`aria-describedby`), resumen de errores con foco, obligatorios indicados, `autocomplete` correcto.
- [ ] F09/F10: `aria-expanded`, `aria-current="page"`, `nav` etiquetada; skip link funcional como primer Tab.
- [ ] F11: el `<title>` cambia en cada ruta (incluyendo login y 404).
- [ ] F12: a 320 px de ancho CSS (zoom 400 %) no hay scroll horizontal de página (excepto tablas), ni pérdida de contenido o funciones; texto escala a 200 %.
- [ ] F13: carga, error, vacío, guardado, borrado y cambio de disponibilidad se anuncian con un lector de pantalla (NVDA/VoiceOver).
- [ ] F14/F15: tablas con caption y `scope`; jerarquía h1 > h2 sin saltos.
- [ ] F16: objetivos táctiles ≥24x24 px (2.5.8).
- [ ] F17: el estado "sin stock" no depende solo del color.
- [ ] F18/F19: login y 404 con `<main>`; el foco va al contenido al cambiar de ruta y no se pierde al eliminar.
- [ ] F22: `prefers-reduced-motion` respetado.
- [ ] Prueba final: axe DevTools + Lighthouse (Accessibility 100) en login, dashboard, 4 listados y 4 formularios; recorrido completo solo con teclado y con un lector de pantalla; replicar los cambios de `styles.css` en `web-shared/src/lib/styles/base.css` y probar `login` en las 3 apps.
