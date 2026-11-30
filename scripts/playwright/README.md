# Demos y comprobaciones con Playwright

Scripts independientes del monorepo (tienen su propio `package.json`, no son un workspace).

## Requisitos

- Node 22+
- API en `:3000` con datos de prueba (`npm run seed`, `npm run dev:api`)
- web-admin en `:4200` (`npm run dev:admin`)

## Uso

```bash
cd scripts/playwright
npm install
npx playwright install chromium
npm run dish-form                     # graba la demo por teclado
node --test a11y-dish-form.test.mjs   # axe (WCAG 2.2 AA) + foco visible
```

`npm run dish-form` recorre el formulario de platos solo con el teclado (errores de validación, añadir/eliminar ingrediente, guardado correcto), comprueba el foco tras cada pulsación y genera el vídeo en `scripts/playwright/output/dish-form-keyboard.webm` (no se versiona).

Variables opcionales: `BASE_URL` (por defecto `http://localhost:4200`) y `RESTAURANT_ID` (por defecto `rest-1`).
