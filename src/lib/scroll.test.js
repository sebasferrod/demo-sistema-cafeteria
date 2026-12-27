/**
 * Tests de la lógica de visibilidad de la barra superior (src/lib/scroll.js).
 * Es lógica pura: no necesita navegador.
 */
import { describe, expect, it } from 'vitest'
import { decisionMenu } from './scroll.js'

describe('decisionMenu', () => {
  it('cerca del tope de la página siempre muestra la barra', () => {
    expect(decisionMenu(20, 100)).toBe('mostrar')
    expect(decisionMenu(0, 0)).toBe('mostrar')
  })

  it('al bajar más de un movimiento mínimo oculta la barra', () => {
    expect(decisionMenu(300, 200)).toBe('ocultar')
  })

  it('al subir más de un movimiento mínimo vuelve a mostrar la barra', () => {
    expect(decisionMenu(200, 300)).toBe('mostrar')
  })

  it('los movimientos chicos no cambian la visibilidad', () => {
    expect(decisionMenu(250, 248)).toBeNull()
  })
})
