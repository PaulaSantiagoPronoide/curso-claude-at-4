import { signal, importProvidersFrom } from '@angular/core'
import { TestBed, ComponentFixture } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { LucideAngularModule, ChevronLeft, Trash2, Plus } from 'lucide-angular'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { DishFormComponent } from './dish-form.component'
import { DishStore } from '../../store/dish.store'
import { IngredientStore } from '../../../ingredients/store/ingredient.store'

const flush = () => new Promise(resolve => setTimeout(resolve))

describe('DishFormComponent (accesibilidad)', () => {
  let fixture: ComponentFixture<DishFormComponent>
  let el: HTMLElement
  const dishStore = { create: vi.fn(async () => {}), update: vi.fn(async () => {}) }
  const ingredientStore = {
    ingredients: signal([{ id: 'i1', name: 'Queso', unit: 'kg' }]),
    loadByRestaurant: vi.fn()
  }

  beforeEach(() => {
    dishStore.create.mockClear()
    TestBed.configureTestingModule({
      imports: [DishFormComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick({ ChevronLeft, Trash2, Plus })),
        { provide: DishStore, useValue: dishStore },
        { provide: IngredientStore, useValue: ingredientStore }
      ]
    })
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
    fixture = TestBed.createComponent(DishFormComponent)
    el = fixture.nativeElement
    document.body.appendChild(el)
    fixture.detectChanges()
  })

  afterEach(() => el.remove())

  const submit = async () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click()
    fixture.detectChanges()
    await flush()
  }

  it('se crea', () => {
    expect(fixture.componentInstance).toBeTruthy()
  })

  // Tarea 2
  it('cada campo tiene nombre accesible por label, dentro de un form con h1', () => {
    for (const [id, texto] of [
      ['dish-name', 'Nombre del plato'], ['dish-price', 'Precio'],
      ['dish-category', 'Categoría'], ['dish-available', 'Disponible'],
      ['dish-description', 'Descripción'], ['new-ingredient', 'Ingrediente'],
      ['new-ingredient-qty', 'Cantidad']
    ]) {
      expect(el.querySelector(`label[for="${id}"]`)?.textContent, id).toContain(texto)
      expect(el.querySelector(`#${id}`), id).not.toBeNull()
    }
    expect(el.querySelector('form')).not.toBeNull()
    expect(el.querySelector('h1')?.textContent).toContain('Nuevo plato')
  })

  // Tarea 3
  it('las acciones son botones/enlaces nativos con nombre accesible', () => {
    expect(el.querySelector('button[type="submit"]')?.textContent).toContain('Guardar')
    expect(el.querySelector('button[type="button"]')?.textContent).toContain('Añadir ingrediente')
    expect(el.querySelector('a.btn')?.textContent).toContain('Cancelar')
    expect(el.querySelectorAll('div[class*="btn"], div.chip-remove').length).toBe(0)
  })

  it('el botón de eliminar ingrediente tiene aria-label', () => {
    fixture.componentInstance.form.ingredients = [{ ingredientId: 'i1', quantity: 2 }]
    fixture.detectChanges()
    const boton = el.querySelector('button.chip-remove')!
    expect(boton.getAttribute('aria-label')).toContain('Eliminar ingrediente Queso')
  })

  // Tarea 4
  it('muestra errores por campo y los enlaza con aria-describedby', async () => {
    await submit()
    const nombre = el.querySelector('#dish-name')!
    expect(nombre.getAttribute('aria-invalid')).toBe('true')
    const idError = nombre.getAttribute('aria-describedby')!
    expect(el.querySelector(`#${idError}`)?.textContent).toContain('obligatorio')
    expect(el.querySelector('#dish-price')?.getAttribute('aria-invalid')).toBe('true')
  })

  it('no llama al store si hay errores', async () => {
    await submit()
    expect(dishStore.create).not.toHaveBeenCalled()
  })

  // Tarea 5
  it('al enviar con errores el foco va al resumen y sus enlaces llevan al campo', async () => {
    await submit()
    const resumen = el.querySelector('#error-summary') as HTMLElement
    expect(document.activeElement).toBe(resumen)
    expect(resumen.querySelectorAll('a').length).toBe(2)
    resumen.querySelector<HTMLAnchorElement>('a')!.click()
    await flush()
    expect(document.activeElement?.id).toBe('dish-name')
  })

  it('con datos correctos guarda el plato', async () => {
    const c = fixture.componentInstance
    c.form.name = 'Tarta'
    c.form.price = 6.5
    await submit()
    expect(dishStore.create).toHaveBeenCalledOnce()
    expect(el.querySelector('#error-summary')).toBeNull()
  })

  // Tarea 6
  it('añadir y eliminar ingrediente anuncia el cambio y mantiene el foco', async () => {
    const c = fixture.componentInstance
    c.newIngredientId = 'i1'
    c.newIngredientQty = 2
    c.addIngredient()
    fixture.detectChanges()
    await flush()
    expect(el.querySelector('[role="status"]')?.textContent).toContain('añadido')
    expect(document.activeElement?.id).toBe('new-ingredient')

    c.removeIngredient('i1')
    fixture.detectChanges()
    await flush()
    expect(el.querySelector('[role="status"]')?.textContent).toContain('eliminado')
    expect(document.activeElement?.id).toBe('new-ingredient')
  })

  it('añadir sin ingrediente muestra un error enlazado al campo', async () => {
    fixture.componentInstance.addIngredient()
    fixture.detectChanges()
    const select = el.querySelector('#new-ingredient')!
    expect(select.getAttribute('aria-invalid')).toBe('true')
    const idError = select.getAttribute('aria-describedby')!
    expect(el.querySelector(`#${idError}`)?.textContent).toContain('Selecciona un ingrediente')
  })

  it('añadir con cantidad 0 muestra error', () => {
    const c = fixture.componentInstance
    c.newIngredientId = 'i1'
    c.newIngredientQty = 0
    c.addIngredient()
    fixture.detectChanges()
    expect(el.querySelector('#ingredient-error')?.textContent).toContain('cantidad')
    expect(c.form.ingredients.length).toBe(0)
  })

  // Tarea 7
  it('Enter en cantidad añade el ingrediente y no envía el formulario', () => {
    const c = fixture.componentInstance
    const enviar = vi.spyOn(c, 'onSubmit')
    c.newIngredientId = 'i1'
    c.newIngredientQty = 1
    const qty = el.querySelector('#new-ingredient-qty') as HTMLInputElement
    const ev = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true })
    qty.dispatchEvent(ev)
    expect(ev.defaultPrevented).toBe(true)
    expect(c.form.ingredients.length).toBe(1)
    expect(enviar).not.toHaveBeenCalled()
  })
})
