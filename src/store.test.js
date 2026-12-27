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

describe('acciones de órdenes', () => {
  it('sendOrder crea la orden de la mesa con pedidos pendientes y avanza el número', async () => {
    store = await loadStore()

    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 2 }])

    const state = store.getState()
    expect(state.ordenes).toHaveLength(1)
    expect(state.ordenes[0]).toMatchObject({
      id: 'orden-1',
      numero: 1,
      mesaId: 'mesa-2',
      cuentaSolicitada: false,
      cerradaEn: null,
    })
    expect(state.ordenes[0].pedidos[0]).toMatchObject({
      id: 'orden-1-p1',
      productoId: 'cafe-chico',
      cantidad: 2,
      precioUnitario: 1800,
      estado: 'pendiente',
    })
    expect(state.proximoNumeroOrden).toBe(2)
    expect(JSON.parse(storage.getItem(store.STORAGE_KEY)).ordenes).toHaveLength(1)
  })

  it('sendOrder agrega pedidos a la orden abierta de la misma mesa', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.sendOrder('mesa-2', [{ productoId: 'medialuna-manteca', cantidad: 3 }])

    const state = store.getState()
    expect(state.ordenes).toHaveLength(1)
    expect(state.ordenes[0].pedidos.map((pedido) => pedido.id)).toEqual([
      'orden-1-p1',
      'orden-1-p2',
    ])
    expect(state.proximoNumeroOrden).toBe(2)
  })

  it('sendOrder con carrito vacío no hace nada', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [])
    expect(store.getState().ordenes).toHaveLength(0)
    expect(storage.getItem(store.STORAGE_KEY)).toBeNull()
  })

  it('sendOrder no agrega pedidos si la cuenta ya fue solicitada', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.requestBill('orden-1')

    store.sendOrder('mesa-2', [{ productoId: 'medialuna-manteca', cantidad: 1 }])

    expect(store.getState().ordenes[0].pedidos).toHaveLength(1)
  })

  it('updateOrderItemQuantity cambia la cantidad de un pedido pendiente', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])

    store.updateOrderItemQuantity('orden-1', 'orden-1-p1', 4)

    expect(store.getState().ordenes[0].pedidos[0].cantidad).toBe(4)
  })

  it('updateOrderItemQuantity ignora pedidos que ya están en preparación', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    // Simulamos que el administrador ya mandó el pedido a preparar.
    store.setState((prev) => ({
      ...prev,
      ordenes: prev.ordenes.map((orden) => ({
        ...orden,
        pedidos: orden.pedidos.map((pedido) => ({ ...pedido, estado: 'en_preparacion' })),
      })),
    }))

    store.updateOrderItemQuantity('orden-1', 'orden-1-p1', 4)

    expect(store.getState().ordenes[0].pedidos[0].cantidad).toBe(1)
  })

  it('removeOrderItem quita un pedido pendiente', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.sendOrder('mesa-2', [{ productoId: 'medialuna-manteca', cantidad: 2 }])

    store.removeOrderItem('orden-1', 'orden-1-p1')

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos.map((pedido) => pedido.id)).toEqual(['orden-1-p2'])
  })

  it('removeOrderItem borra la orden si era el último pedido', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])

    store.removeOrderItem('orden-1', 'orden-1-p1')

    expect(store.getState().ordenes).toHaveLength(0)
  })

  it('removeOrderItem no quita pedidos en preparación', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.setState((prev) => ({
      ...prev,
      ordenes: prev.ordenes.map((orden) => ({
        ...orden,
        pedidos: orden.pedidos.map((pedido) => ({ ...pedido, estado: 'en_preparacion' })),
      })),
    }))

    store.removeOrderItem('orden-1', 'orden-1-p1')

    expect(store.getState().ordenes[0].pedidos).toHaveLength(1)
  })

  it('requestBill marca la cuenta como solicitada', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])

    store.requestBill('orden-1')

    const orden = store.getState().ordenes[0]
    expect(orden.cuentaSolicitada).toBe(true)
    expect(typeof orden.cuentaSolicitadaEn).toBe('number')
  })

  it('payOrder cierra la orden y después se puede abrir una nueva en la misma mesa', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])

    store.payOrder('orden-1')

    expect(typeof store.getState().ordenes[0].cerradaEn).toBe('number')

    // La mesa quedó libre: un nuevo envío crea la orden número 2.
    store.sendOrder('mesa-2', [{ productoId: 'medialuna-manteca', cantidad: 1 }])
    const state = store.getState()
    expect(state.ordenes).toHaveLength(2)
    expect(state.ordenes[1]).toMatchObject({ id: 'orden-2', numero: 2, cerradaEn: null })
  })
})
