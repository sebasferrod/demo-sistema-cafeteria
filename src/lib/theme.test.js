/**
 * Tests de la lógica del tema (src/lib/theme.js).
 * Sin navegador: se simulan `window.matchMedia`, `localStorage` y `document`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  THEME_CLARO,
  THEME_KEY,
  THEME_OSCURO,
  applyTheme,
  getInitialTheme,
  getSystemTheme,
  saveTheme,
} from './theme.js'

/** localStorage falso, igual que en el resto de los tests. */
function createMemoryStorage() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value))
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}

let storage

beforeEach(() => {
  storage = createMemoryStorage()
  vi.stubGlobal('localStorage', storage)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getSystemTheme', () => {
  it('devuelve oscuro si el sistema prefiere oscuro', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) })
    expect(getSystemTheme()).toBe(THEME_OSCURO)
  })

  it('devuelve claro si el sistema no pide oscuro', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
    expect(getSystemTheme()).toBe(THEME_CLARO)
  })

  it('devuelve claro si no hay window o matchMedia', () => {
    vi.stubGlobal('window', undefined)
    expect(getSystemTheme()).toBe(THEME_CLARO)

    vi.stubGlobal('window', {})
    expect(getSystemTheme()).toBe(THEME_CLARO)
  })
})

describe('getInitialTheme', () => {
  it('usa el tema guardado cuando es válido', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
    storage.setItem(THEME_KEY, THEME_OSCURO)

    expect(getInitialTheme()).toBe(THEME_OSCURO)
  })

  it('sin nada guardado sigue al sistema', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) })
    expect(getInitialTheme()).toBe(THEME_OSCURO)
  })

  it('ignora un valor guardado inválido y sigue al sistema', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
    storage.setItem(THEME_KEY, 'violeta')

    expect(getInitialTheme()).toBe(THEME_CLARO)
  })
})

describe('applyTheme y saveTheme', () => {
  it('applyTheme escribe data-theme en el elemento raíz del documento', () => {
    vi.stubGlobal('document', { documentElement: { dataset: {} } })

    applyTheme(THEME_OSCURO)

    expect(document.documentElement.dataset.theme).toBe(THEME_OSCURO)
  })

  it('saveTheme guarda el tema en localStorage', () => {
    saveTheme(THEME_OSCURO)
    expect(storage.getItem(THEME_KEY)).toBe(THEME_OSCURO)
  })

  it('no rompe si no hay documento ni localStorage', () => {
    vi.stubGlobal('document', undefined)
    vi.stubGlobal('localStorage', undefined)

    expect(() => {
      applyTheme(THEME_OSCURO)
      saveTheme(THEME_OSCURO)
    }).not.toThrow()
  })
})
