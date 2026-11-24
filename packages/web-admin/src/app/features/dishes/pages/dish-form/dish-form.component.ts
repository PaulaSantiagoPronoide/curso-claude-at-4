import { Component, ElementRef, inject, OnInit, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { firstValueFrom } from 'rxjs'
import { DishStore } from '../../store/dish.store'
import { DishService } from '../../services/dish.service'
import { IngredientStore } from '../../../ingredients/store/ingredient.store'
import type { CreateDishDto, DishCategory } from '../../models/dish.model'

@Component({
  selector: 'app-dish-form',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './dish-form.component.html',
  styleUrl: './dish-form.component.css'
})
export class DishFormComponent implements OnInit {
  private readonly store = inject(DishStore)
  private readonly service = inject(DishService)
  readonly ingredientStore = inject(IngredientStore)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  isEditing = false
  dishId: string | null = null
  restaurantId: string = ''
  loading = signal(false)
  error = signal<string | null>(null)
  nameError = signal<string | null>(null)
  priceError = signal<string | null>(null)
  ingredientError = signal<string | null>(null)
  statusMessage = signal('')
  errorSummary = signal<{ fieldId: string; message: string }[]>([])

  categories: DishCategory[] = ['entrante', 'principal', 'postre', 'bebida']

  form: CreateDishDto = {
    name: '',
    description: null,
    price: 0,
    category: 'principal',
    available: true,
    ingredients: []
  }

  newIngredientId = ''
  newIngredientQty = 1

  get pageTitle(): string {
    return this.isEditing ? 'Editar plato' : 'Nuevo plato'
  }

  get listUrl(): string {
    return `/restaurants/${this.restaurantId}/dishes`
  }

  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      'entrante': 'Entrante',
      'principal': 'Principal',
      'postre': 'Postre',
      'bebida': 'Bebida'
    }
    return labels[category] ?? category
  }

  ngOnInit(): void {
    this.restaurantId = this.route.parent?.snapshot.params['restaurantId'] ?? ''
    const id = this.route.snapshot.paramMap.get('id')

    if (this.restaurantId) {
      this.ingredientStore.loadByRestaurant(this.restaurantId)
    }

    if (id && this.restaurantId) {
      this.isEditing = true
      this.dishId = id
      this.loadDish()
    }
  }

  private async loadDish(): Promise<void> {
    this.loading.set(true)
    try {
      const dish = await firstValueFrom(this.service.getById(this.restaurantId, this.dishId!))
      this.form = {
        name: dish.name,
        description: dish.description,
        price: dish.price,
        category: dish.category,
        available: dish.available,
        ingredients: [...dish.ingredients]
      }
    } catch {
      this.error.set('No se pudo cargar el plato.')
    } finally {
      this.loading.set(false)
    }
  }

  addIngredient(): void {
    this.ingredientError.set(null)
    if (!this.newIngredientId) {
      this.ingredientError.set('Selecciona un ingrediente.')
      this.focusById('new-ingredient')
      return
    }
    if (!this.newIngredientQty || this.newIngredientQty <= 0) {
      this.ingredientError.set('Indica una cantidad mayor que 0.')
      this.focusById('new-ingredient-qty')
      return
    }
    if (this.form.ingredients.some(i => i.ingredientId === this.newIngredientId)) {
      this.ingredientError.set('Ese ingrediente ya está añadido.')
      this.focusById('new-ingredient')
      return
    }

    const name = this.getIngredientName(this.newIngredientId)
    this.form.ingredients = [
      ...this.form.ingredients,
      { ingredientId: this.newIngredientId, quantity: this.newIngredientQty }
    ]
    this.newIngredientId = ''
    this.newIngredientQty = 1
    this.statusMessage.set(`Ingrediente ${name} añadido.`)
    this.focusById('new-ingredient')
  }

  removeIngredient(ingredientId: string): void {
    const name = this.getIngredientName(ingredientId)
    this.form.ingredients = this.form.ingredients.filter(i => i.ingredientId !== ingredientId)
    this.statusMessage.set(`Ingrediente ${name} eliminado.`)
    // El botón pulsado desaparece: devolvemos el foco a un elemento estable (WCAG 2.4.3)
    this.focusById('new-ingredient')
  }

  focusField(event: Event, fieldId: string): void {
    event.preventDefault()
    this.focusById(fieldId)
  }

  private focusById(id: string): void {
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(`#${id}`)?.focus())
  }

  private validate(): boolean {
    const summary: { fieldId: string; message: string }[] = []
    const name = this.form.name?.trim()
    const price = this.form.price

    this.nameError.set(name ? null : 'El nombre del plato es obligatorio.')
    this.priceError.set(price != null && Number(price) > 0 ? null : 'El precio debe ser mayor que 0.')

    if (this.nameError()) summary.push({ fieldId: 'dish-name', message: this.nameError()! })
    if (this.priceError()) summary.push({ fieldId: 'dish-price', message: this.priceError()! })
    this.errorSummary.set(summary)
    return summary.length === 0
  }

  getIngredientName(ingredientId: string): string {
    const ingredient = this.ingredientStore.ingredients().find(i => i.id === ingredientId)
    return ingredient ? `${ingredient.name} (${ingredient.unit})` : ingredientId
  }

  async onSubmit(): Promise<void> {
    this.error.set(null)
    if (!this.validate()) {
      this.focusById('error-summary')
      return
    }
    this.loading.set(true)
    try {
      if (this.isEditing && this.dishId) {
        await this.store.update(this.restaurantId, this.dishId, this.form)
      } else {
        await this.store.create(this.restaurantId, this.form)
      }
      this.router.navigate(['/restaurants', this.restaurantId, 'dishes'])
    } catch (err: any) {
      this.error.set(err?.error?.message ?? 'Error al guardar el plato.')
      this.focusById('error-summary')
    } finally {
      this.loading.set(false)
    }
  }
}
