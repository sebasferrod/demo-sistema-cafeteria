/**
 * Tests de las utilidades de formato (src/lib/format.js).
 */
import { describe, expect, it } from 'vitest'
import { formatPrice } from './format.js'

/** Quita los espacios especiales (no separables) para comparar cómodo. */
function normalizar(texto) {
  return texto.replace(/\u00a0/g, ' ')
}

describe('formatPrice', () => {
  it('formatea pesos argentinos con separador de miles y sin centavos', () => {
    expect(normalizar(formatPrice(1800))).toBe('$ 1.800')
  })

  it('formatea montos de un dígito y de más de seis cifras', () => {
    expect(normalizar(formatPrice(0))).toBe('$ 0')
    expect(normalizar(formatPrice(1234567))).toBe('$ 1.234.567')
  })
})
