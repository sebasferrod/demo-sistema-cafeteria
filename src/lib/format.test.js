/**
 * Tests de las utilidades de formato (src/lib/format.js).
 */
import { describe, expect, it } from 'vitest'
import { formatClockTime, formatElapsed, formatPrice } from './format.js'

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

describe('formatClockTime', () => {
  it('devuelve hora y minutos con dos dígitos', () => {
    // Se construye con componentes locales para no depender de la zona horaria.
    const ts = new Date(2026, 0, 15, 9, 5).getTime()
    expect(formatClockTime(ts)).toBe('09:05')
  })
})

describe('formatElapsed', () => {
  const inicio = 1_000_000

  it('muestra "menos de 1 min" en el primer minuto', () => {
    expect(formatElapsed(inicio, inicio + 45_000)).toBe('menos de 1 min')
  })

  it('muestra los minutos transcurridos', () => {
    expect(formatElapsed(inicio, inicio + 20 * 60_000)).toBe('20 min')
  })

  it('muestra horas y minutos a partir de la hora', () => {
    expect(formatElapsed(inicio, inicio + 75 * 60_000)).toBe('1 h 15 min')
  })

  it('nunca devuelve un tiempo negativo', () => {
    expect(formatElapsed(inicio, inicio - 5_000)).toBe('menos de 1 min')
  })
})
