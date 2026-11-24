# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Resttek: plataforma de gestión de restaurantes. Monorepo con npm workspaces (`packages/*`): una API Express 5 + TypeScript (SQLite) y tres apps Angular 21 (`web-admin`, `web-empleados`, `web-clientes`) más la librería `web-shared`. La documentación del proyecto está en español; detalle completo en `docs/arquitectura/` y `docs/dominio/`.

## Comandos

Todo se ejecuta desde la raíz (Node 22+, npm 10+):

```bash
npm install                # una sola vez, instala todos los workspaces
npm run seed               # datos de prueba (idempotente, INSERT OR IGNORE); imprime credenciales
npm run dev:api            # API en :3000 (tsx watch); healthcheck: GET /health (sin prefijo /api/v1)
npm run dev:admin          # :4200
npm run dev:empleados      # :4201
npm run dev:clientes       # :4202
npm test                   # Vitest, solo existe en packages/api
```

- Test individual / watch (dentro de `packages/api`): `npx vitest run src/path/Fichero.test.ts`, `npx vitest run -t "nombre del test"`, `npm run test:watch`.
- Los frontends se construyen con `npm run build -w @resttek/web-<nombre>`. No hay linter ni tests configurados en los frontends.
- Arranca la API antes que los frontends: todos hacen proxy de `/api` a `localhost:3000` (`proxy.conf.json`).
- Credenciales de prueba: la contraseña de cada usuario es su propio email (`admin@resttek.com`, `gerente1@resttek.com`, `cocinero1@resttek.com`, `camarero1@resttek.com`, `cliente1@resttek.com`).
- `scripts/seed-issues.sh` crea issues de GitHub desde `scripts/issues.json` (requiere `gh` y `jq`); es independiente de la app.

## Arquitectura de la API (`packages/api`)

Conviven **dos estilos** y hay que saber cuál aplica antes de tocar código:

1. **Hexagonal + DDD solo en `src/contexts/employee`** (`domain/`, `application/`, `infrastructure/`). Es la única entidad de dominio con comportamiento (`Employee`: constructor privado + `Employee.create()`), con casos de uso de un solo método `execute()` y interfaces con prefijo `I` (`IEmployeeRepository`). El cableado de dependencias está en `infrastructure/http/dependencies.ts`. `contexts/shared` contiene `Email`, los middlewares (`authenticate`, `authorize`) y el `errorHandler`.
2. **Por capas para `restaurant`, `dish`, `ingredient`, `order`**: `models/`, `repositories/`, `services/`, `controllers/`, `routes/`, un fichero por dominio. Aquí los modelos son `interface` planas; la validación vive en los servicios y en funciones `normalizeX()` de los modelos. La interfaz del repositorio (sin prefijo `I`) convive con su implementación SQLite en el mismo fichero. La composición de dependencias se hace en el propio fichero de rutas.

Detalles que sorprenden:
- Rutas bajo `/api/v1`; los routers anidados (`/restaurants/:restaurantId/...`) necesitan `Router({ mergeParams: true })`.
- ESM (`"type": "module"`, `nodenext`): los imports llevan extensión `.js`. Path aliases `@config`, `@errors`, `@shared`, `@employee`, `@models`, `@repositories`, `@services`, `@controllers`, `@routes`, `@scripts` (base `./src`; en tests los resuelve `vite-tsconfig-paths`).
- Errores: `AppError` → errores en `errors/DomainErrors.ts`. El `errorHandler` decide el HTTP por **nombre de clase** (404 para los `*NotFoundError` de employee/restaurant/ingredient/dish, 401 `InvalidCredentialsError`, 400 el resto). `OrderNotFoundError` no está en la lista de 404 y `OrderController` no usa `next(error)` (maneja sus errores a mano), por lo que `GET /orders/:id` da 404 pero el `PATCH` de estado da 400.
- Las rutas de pedidos no usan `authorize()`: cualquier usuario autenticado puede cambiar el estado de cualquier ítem. Al crear un pedido, un ítem con `quantity: 3` se guarda como 3 filas con `quantity: 1`.
- `GET /restaurants` devuelve todos si el rol es `admin`; si no, solo el restaurante del `restaurantId` del JWT.
- Base de datos: `dbConfig` (`config/database.ts`) es una instancia exportada (no singleton estricto); `:memory:` si `NODE_ENV=test`, si no `packages/api/resttek.db`. Las tablas se crean al iniciar (`CREATE TABLE IF NOT EXISTS`); no hay migraciones. Los repositorios convierten `snake_case` a `camelCase` con alias en el SQL.
- Roles: `admin`, `manager`, `camarero`, `cocinero`, `cliente`.
- Los tests (Vitest) son unitarios y están junto al código; los casos de uso usan mocks en `application/mocks/`.

## Arquitectura de los frontends

- Angular 21: standalone components, signals, **zoneless** (sin `zone.js`), guards/interceptors funcionales, iconos con `lucide-angular`.
- `web-admin` y `web-empleados` son feature-based (`features/<feature>/{models,pages,services,store}`). El patrón es un **Store** `providedIn: 'root'` con signals privadas expuestas con `.asReadonly()` (datos/`loading`/`error`), que envuelve el service con `firstValueFrom`; los componentes solo hablan con el store. `OrderStore` en empleados hace polling cada 30 s (no hay websockets).
- `web-clientes` **no** sigue ese patrón: modelos y servicios están en `core/`, el único store es `CartStore` (local, sin HTTP) y los componentes consumen los `Observable` con `.subscribe()` directamente, con polling por `setInterval` (5 s en detalle de pedido, 10 s en "Mis pedidos"). El componente raíz se llama `App` (`app.ts`), no `AppComponent`.
- `@resttek/web-shared` (login/registro, `AuthService`/`AuthStore`/guard, interceptores de auth y error 401, token `API_URL`, `base.css` con el design system, logo) se consume **directamente desde el fuente** (`main: src/index.ts`, sin build). Los cambios en ella no se recargan en caliente: hay que reiniciar el dev server del frontend.
