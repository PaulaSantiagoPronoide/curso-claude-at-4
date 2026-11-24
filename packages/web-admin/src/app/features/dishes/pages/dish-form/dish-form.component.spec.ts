import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { describe, it, expect, beforeEach } from 'vitest'
import { DishFormComponent } from './dish-form.component'

describe('DishFormComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DishFormComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    })
  })

  it('se crea', () => {
    const fixture = TestBed.createComponent(DishFormComponent)
    expect(fixture.componentInstance).toBeTruthy()
  })
})
