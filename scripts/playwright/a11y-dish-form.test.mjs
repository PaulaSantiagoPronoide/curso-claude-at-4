import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const BASE = process.env.BASE_URL ?? 'http://localhost:4200'

test('formulario de platos sin violaciones WCAG 2.2 AA y con foco visible', async () => {
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto(`${BASE}/login`)
    await page.fill('#email', 'admin@resttek.com')
    await page.fill('#password', 'admin@resttek.com')
    await page.click('button[type=submit]')
    await page.waitForURL(/dashboard|restaurants/)
    await page.goto(`${BASE}/restaurants/rest-1/dishes/new`)
    await page.waitForSelector('#dish-name')

    const analyze = () => new AxeBuilder({ page }).include('app-dish-form')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()

    // Estado inicial
    assert.deepEqual((await analyze()).violations.map(v => v.id), [])

    // Foco visible en cada control
    for (const sel of ['#dish-name', '#dish-price', '#dish-category', '#dish-available',
      '#dish-description', '#new-ingredient', '#new-ingredient-qty', 'button[type=submit]']) {
      await page.keyboard.press('Tab')
      await page.focus(sel)
      const outline = await page.$eval(sel, e => {
        const s = getComputedStyle(e)
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }
      })
      assert.notEqual(outline.style, 'none', `${sel} sin outline`)
      assert.ok(outline.width >= 2, `${sel} outline < 2px`)
    }

    // Estado con errores
    await page.focus('button[type=submit]')
    await page.keyboard.press('Enter')
    await page.waitForSelector('#error-summary')
    assert.deepEqual((await analyze()).violations.map(v => v.id), [])
  } finally {
    await browser.close()
  }
})
