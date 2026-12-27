/**
 * Tests de la capa de estado (src/store.js).
 *
 * Se ejecutan en Node (sin navegador), así que reemplazamos `localStorage`
 * por una implementación en memoria y reimportamos el módulo en cada test
 * para arrancar siempre desde cero.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** localStorage falso: guarda pares clave/valor en un Map. */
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
    clear: () => {
      data.clear()
    },
  }
}

let storage
let store

/** Reimporta el módulo limpio para que su estado en memoria sea nuevo. */
async function loadStore() {
  vi.resetModules()
  return import('./store.js')
}

beforeEach(() => {
  storage = createMemoryStorage()
  vi.stubGlobal('localStorage', storage)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('store', () => {
  it('arranca con el salón de data/salon.json y sin órdenes', async () => {
    store = await loadStore()
    const state = store.getState()

    expect(state.version).toBe(store.STATE_VERSION)
    expect(state.ordenes).toEqual([])
    expect(state.proximoNumeroOrden).toBe(1)
    expect(state.mesas).toHaveLength(8)
    expect(state.mesas[0]).toMatchObject({ id: 'mesa-1', numero: 1, sillas: 2 })
    expect(state.mozos.length).toBeGreaterThan(0)
  })

  it('setState persiste en localStorage y notifica a los suscriptores', async () => {
    store = await loadStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.setState((prev) => ({ ...prev, proximoNumeroOrden: 2 }))

    expect(listener).toHaveBeenCalledTimes(1)
    const saved = JSON.parse(storage.getItem(store.STORAGE_KEY))
    expect(saved.proximoNumeroOrden).toBe(2)
  })

  it('setState con el mismo estado no notifica ni persiste', async () => {
    store = await loadStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.setState((prev) => prev)

    expect(listener).not.toHaveBeenCalled()
    expect(storage.getItem(store.STORAGE_KEY)).toBeNull()
  })

  it('ignora un JSON corrupto y arranca con el estado inicial', async () => {
    storage.setItem('sistema-cafeteria-demo:v1', '{esto no es json')

    store = await loadStore()

    expect(store.getState().ordenes).toEqual([])
    expect(store.getState().proximoNumeroOrden).toBe(1)
  })

  it('descarta un estado guardado con otra versión', async () => {
    storage.setItem(
      'sistema-cafeteria-demo:v1',
      JSON.stringify({ version: 0, ordenes: [{ id: 'vieja' }], proximoNumeroOrden: 99 }),
    )

    store = await loadStore()

    expect(store.getState().ordenes).toEqual([])
    expect(store.getState().proximoNumeroOrden).toBe(1)
  })

  it('resetState vuelve al estado inicial, borra la clave y notifica', async () => {
    store = await loadStore()
    store.setState((prev) => ({ ...prev, proximoNumeroOrden: 7 }))
    const listener = vi.fn()
    store.subscribe(listener)

    store.resetState()

    expect(store.getState().proximoNumeroOrden).toBe(1)
    expect(storage.getItem(store.STORAGE_KEY)).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('relee el estado cuando otra pestaña cambia el almacenamiento', async () => {
    const handlers = {}
    vi.stubGlobal('window', {
      addEventListener: (type, handler) => {
        handlers[type] = handler
      },
    })
    store = await loadStore()
    const listener = vi.fn()
    store.subscribe(listener)

    // Otra pestaña guarda un estado distinto y el navegador dispara el evento.
    const otherTabState = { ...store.getState(), proximoNumeroOrden: 5 }
    storage.setItem(store.STORAGE_KEY, JSON.stringify(otherTabState))
    handlers.storage({ key: store.STORAGE_KEY })

    expect(store.getState().proximoNumeroOrden).toBe(5)
    expect(listener).toHaveBeenCalled()
  })
})
