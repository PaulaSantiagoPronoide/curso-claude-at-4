// Demo en vídeo: formulario de platos de web-admin usado SOLO con el teclado.
// Requisitos: API en :3000 (con seed) y web-admin en :4200.
// Uso: npm install && npx playwright install chromium && npm run dish-form
import { chromium } from 'playwright'
import { mkdirSync, renameSync, rmSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:4200'
const RESTAURANT = process.env.RESTAURANT_ID ?? 'rest-1'
const PAUSE = 1500
const OUT = new URL('./output/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const TMP = OUT + 'tmp'
rmSync(TMP, { recursive: true, force: true })

const browser = await chromium.launch()

// 1) Login (sin grabar) para reutilizar la sesión
const setup = await browser.newContext()
const sp = await setup.newPage()
await sp.goto(`${BASE}/login`)
await sp.fill('#email', 'admin@resttek.com')
await sp.fill('#password', 'admin@resttek.com')
await sp.click('button[type=submit]')
await sp.waitForURL(/dashboard|restaurants/)
const state = await setup.storageState()
await setup.close()

// 2) Contexto con vídeo
const context = await browser.newContext({
  storageState: state,
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: TMP, size: { width: 1280, height: 800 } }
})
const page = await context.newPage()

// Overlay solo para el vídeo: muestra la tecla pulsada y el paso en curso
await page.addInitScript(() => {
  window.addEventListener('DOMContentLoaded', () => {
    const box = document.createElement('div')
    box.setAttribute('aria-hidden', 'true')
    box.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:99999;pointer-events:none;font:600 16px system-ui;color:#fff;background:#111c;padding:10px 14px;border-radius:8px;max-width:520px'
    box.innerHTML = '<div id="pw-step"></div><div id="pw-key" style="margin-top:6px;color:#facc15"></div>'
    document.body.appendChild(box)
    window.addEventListener('keydown', e => {
      const k = [e.shiftKey && e.key !== 'Shift' ? 'Shift+' : '', e.key === ' ' ? 'Espacio' : e.key].join('')
      document.getElementById('pw-key').textContent = '⌨ ' + k
    }, true)
  })
})

const pause = (ms = PAUSE) => page.waitForTimeout(ms)
const step = async text => {
  console.log('•', text)
  await page.evaluate(t => { const s = document.getElementById('pw-step'); if (s) s.textContent = t }, text)
  await pause()
}
const press = async (key, times = 1) => {
  for (let i = 0; i < times; i++) { await page.keyboard.press(key); await pause(900) }
}
const type = async text => { await page.keyboard.type(text, { delay: 90 }); await pause(900) }
const expectFocus = async (selector, what) => {
  const ok = await page.evaluate(sel => document.activeElement?.matches(sel), selector)
  if (!ok) {
    const now = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120))
    throw new Error(`Foco incorrecto (${what}). Esperado ${selector}, actual: ${now}`)
  }
}

await page.goto(`${BASE}/restaurants/${RESTAURANT}/dishes/new`)
await page.waitForSelector('#dish-name')
await page.waitForSelector('#new-ingredient option:nth-child(2)', { state: 'attached' })
// Simula la llegada a la página: el foco empieza en el contenido (se omite el menú lateral)
await page.evaluate(() => document.querySelector('a.back-link').focus())
await step('Formulario «Nuevo plato» — solo teclado')

// --- Parte 1: orden de tabulación y envío con datos incorrectos
await step('1. Recorremos el formulario con Tab (orden lógico)')
await expectFocus('a.back-link', 'enlace volver')
await pause()
await press('Tab'); await expectFocus('#dish-name', 'nombre')
await press('Tab'); await expectFocus('#dish-price', 'precio')
await press('Tab'); await expectFocus('#dish-category', 'categoría')
await press('Tab'); await expectFocus('#dish-available', 'disponible')
await press('Tab'); await expectFocus('#dish-description', 'descripción')
await press('Tab'); await expectFocus('#new-ingredient', 'ingrediente')
await press('Tab'); await expectFocus('#new-ingredient-qty', 'cantidad')
await press('Tab'); await expectFocus('button.btn-secondary[type=button]', 'añadir')
await press('Tab'); await expectFocus('a.btn-secondary', 'cancelar')
await press('Tab'); await expectFocus('button[type=submit]', 'guardar')

await step('2. Enter en «Guardar» con nombre vacío y precio 0: aparecen los errores')
await press('Enter')
await page.waitForSelector('#error-summary')
await expectFocus('#error-summary', 'resumen de errores')
await step('El foco pasa al resumen de errores (lector de pantalla lo anuncia)')
await press('Tab'); await expectFocus('#error-summary a', 'primer enlace de error')
await step('Enter sobre el error lleva el foco al campo con el problema')
await press('Enter'); await expectFocus('#dish-name', 'nombre tras enlace')
await step('Cada campo inválido muestra su mensaje (aria-invalid + aria-describedby)')

// --- Parte 2: añadir y eliminar un ingrediente
await step('3. Añadimos un ingrediente: Tab hasta el selector')
await press('Tab', 5); await expectFocus('#new-ingredient', 'selector de ingrediente')
await press('ArrowDown')
await press('Tab'); await expectFocus('#new-ingredient-qty', 'cantidad')
await page.keyboard.press('Control+a'); await type('2')
await press('Tab'); await expectFocus('button.btn-secondary[type=button]', 'añadir')
await press('Enter')
await page.waitForSelector('.ingredient-chip')
await expectFocus('#new-ingredient', 'foco tras añadir')
await step('Ingrediente añadido (anunciado por aria-live); el foco vuelve al selector')

await step('4. Lo eliminamos: Shift+Tab hasta el botón «Eliminar» y Enter')
await press('Shift+Tab'); await expectFocus('.chip-remove', 'botón eliminar')
await press('Enter')
await page.waitForSelector('.ingredient-chip', { state: 'detached' })
await expectFocus('#new-ingredient', 'foco tras eliminar')
await step('Ingrediente eliminado; el foco no se pierde')

// --- Parte 3: datos correctos y guardar
await step('5. Rellenamos con datos correctos')
await press('Shift+Tab', 5); await expectFocus('#dish-name', 'nombre')
await type('Tarta de queso')
await press('Tab'); await expectFocus('#dish-price', 'precio')
await page.keyboard.press('Control+a'); await type('6.50')
await press('Tab'); await expectFocus('#dish-category', 'categoría')
await press('ArrowDown', 1) // cambia a «Postre» (la lista es: entrante, principal, postre…)
await press('Tab'); await expectFocus('#dish-available', 'disponible')
await press('Tab'); await expectFocus('#dish-description', 'descripción')
await type('Tarta cremosa al horno con base de galleta.')
await press('Tab'); await expectFocus('#new-ingredient', 'ingrediente')
await press('ArrowDown')
await press('Tab'); await press('Control+a'); await type('3')
await press('Tab'); await press('Enter')
await page.waitForSelector('.ingredient-chip')
await step('Ingrediente añadido al plato')

await step('6. Tab hasta «Guardar» y Enter')
await press('Tab', 3) // cantidad -> Añadir -> Cancelar
await press('Tab'); await expectFocus('button[type=submit]', 'guardar')
await press('Enter')
await page.waitForURL(`**/restaurants/${RESTAURANT}/dishes`)
await step('Plato guardado: volvemos a la lista de platos')
await page.waitForSelector('text=Tarta de queso')
await pause(2500)

const video = page.video()
await context.close()
renameSync(await video.path(), OUT + 'dish-form-keyboard.webm')
rmSync(TMP, { recursive: true, force: true })
await browser.close()
console.log('Vídeo guardado en', OUT + 'dish-form-keyboard.webm')
