/**
 * Tests de la capa de estado (src/store.js).
 *
 * Se ejecutan en Node (sin navegador), así que reemplazamos `localStorage`
 * por una implementación en memoria y reimportamos el módulo en cada test
 * para arrancar siempre desde cero.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getActiveOrderForTable, getOrderTotal } from './orders.js'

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
    store.prepareOrderItems('orden-1')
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
    store.prepareOrderItems('orden-1')

    store.requestBill('orden-1')

    const orden = store.getState().ordenes[0]
    expect(orden.cuentaSolicitada).toBe(true)
    expect(typeof orden.cuentaSolicitadaEn).toBe('number')
  })

  it('payOrder cierra la orden y después se puede abrir una nueva en la misma mesa', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.prepareOrderItems('orden-1')

    store.payOrder('orden-1')

    expect(typeof store.getState().ordenes[0].cerradaEn).toBe('number')

    // La mesa quedó libre: un nuevo envío crea la orden número 2.
    store.sendOrder('mesa-2', [{ productoId: 'medialuna-manteca', cantidad: 1 }])
    const state = store.getState()
    expect(state.ordenes).toHaveLength(2)
    expect(state.ordenes[1]).toMatchObject({ id: 'orden-2', numero: 2, cerradaEn: null })
  })
})

describe('cancelar pedido sin consumo', () => {
  it('cancelOrder cancela una orden sin consumo, libera la mesa y no registra cobro', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])

    store.cancelOrder('orden-1')

    const state = store.getState()
    const orden = state.ordenes[0]
    expect(typeof orden.canceladaEn).toBe('number')
    expect(orden.cobro).toBeUndefined()
    expect(getActiveOrderForTable(state.ordenes, 'mesa-2')).toBeNull()
  })

  it('cancelOrder libera las mesas esclavas de la orden', async () => {
    store = await loadStore()
    store.sendOrder('mesa-1', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.setSlaveTables('mesa-1', ['mesa-2'])

    store.cancelOrder('orden-1')

    expect(store.getState().mesas.find((mesa) => mesa.id === 'mesa-2').esclavaDe).toBeNull()
  })

  it('cancelOrder ignora la orden si algún pedido ya se está preparando o se despachó', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [
      { productoId: 'cafe-chico', cantidad: 1 },
      { productoId: 'medialuna-manteca', cantidad: 1 },
    ])
    store.prepareOrderItems('orden-1', ['orden-1-p1'])

    store.cancelOrder('orden-1')

    expect(store.getState().ordenes[0].canceladaEn).toBeUndefined()
  })

  it('requestBill y payOrder ignoran la orden si no hay consumo iniciado', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])

    store.requestBill('orden-1')
    store.payOrder('orden-1')

    const orden = store.getState().ordenes[0]
    expect(orden.cuentaSolicitada).toBe(false)
    expect(orden.cerradaEn).toBeNull()
  })

  it('requestBill funciona cuando hay al menos un pedido en preparación', async () => {
    store = await loadStore()
    store.sendOrder('mesa-2', [
      { productoId: 'cafe-chico', cantidad: 1 },
      { productoId: 'cortado', cantidad: 1 },
    ])
    store.prepareOrderItems('orden-1', ['orden-1-p1'])

    store.requestBill('orden-1')

    expect(store.getState().ordenes[0].cuentaSolicitada).toBe(true)
  })
})

describe('acciones de mostrador', () => {
  /** Crea una orden de prueba con dos pedidos. */
  async function setupOrder() {
    store = await loadStore()
    store.sendOrder('mesa-2', [
      { productoId: 'cafe-chico', cantidad: 1 },
      { productoId: 'medialuna-manteca', cantidad: 2 },
    ])
  }

  it('prepareOrderItems pasa a en preparación solo los pedidos indicados', async () => {
    await setupOrder()

    store.prepareOrderItems('orden-1', ['orden-1-p1'])

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos[0]).toMatchObject({ estado: 'en_preparacion' })
    expect(typeof pedidos[0].preparacionIniciadaEn).toBe('number')
    expect(pedidos[1].estado).toBe('pendiente')
  })

  it('prepareOrderItems sin ids pasa todos los pendientes a en preparación', async () => {
    await setupOrder()

    store.prepareOrderItems('orden-1')

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos.map((pedido) => pedido.estado)).toEqual(['en_preparacion', 'en_preparacion'])
  })

  it('prepareOrderItems con un array vacío no cambia nada', async () => {
    await setupOrder()

    store.prepareOrderItems('orden-1', [])

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos.map((pedido) => pedido.estado)).toEqual(['pendiente', 'pendiente'])
  })

  it('dispatchOrderItems con un array vacío no cambia nada', async () => {
    await setupOrder()

    store.dispatchOrderItems('orden-1', [])

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos.map((pedido) => pedido.estado)).toEqual(['pendiente', 'pendiente'])
  })

  it('dispatchOrderItems marca despachado un pedido en preparación', async () => {
    await setupOrder()
    store.prepareOrderItems('orden-1', ['orden-1-p1'])

    store.dispatchOrderItems('orden-1', ['orden-1-p1'])

    expect(store.getState().ordenes[0].pedidos[0]).toMatchObject({ estado: 'despachado' })
    expect(typeof store.getState().ordenes[0].pedidos[0].despachadoEn).toBe('number')
  })

  it('dispatchOrderItems permite despachar directo un pedido pendiente (producto sin preparación)', async () => {
    await setupOrder()

    store.dispatchOrderItems('orden-1', ['orden-1-p2'])

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos[1].estado).toBe('despachado')
    expect(pedidos[0].estado).toBe('pendiente')
  })

  it('dispatchOrderItems sin ids despacha todos los pedidos no despachados', async () => {
    await setupOrder()
    store.prepareOrderItems('orden-1', ['orden-1-p1'])

    store.dispatchOrderItems('orden-1')

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos.map((pedido) => pedido.estado)).toEqual(['despachado', 'despachado'])
  })

  it('chargeOrder cierra la orden y guarda mozo, propina y total', async () => {
    await setupOrder()
    store.prepareOrderItems('orden-1')
    store.dispatchOrderItems('orden-1')

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 500 })

    const orden = store.getState().ordenes[0]
    expect(typeof orden.cerradaEn).toBe('number')
    expect(orden.cuentaSolicitada).toBe(true)
    expect(orden.cobro).toMatchObject({
      mozoId: 'mozo-1',
      mozoNombre: 'Lucía',
      propina: 500,
      total: 1800 + 2 * 900,
    })
    expect(typeof orden.cobro.cobradaEn).toBe('number')
  })

  it('chargeOrder ignora un mozo inexistente o una propina inválida', async () => {
    await setupOrder()

    store.chargeOrder('orden-1', { mozoId: 'mozo-x', propina: 0 })
    expect(store.getState().ordenes[0].cerradaEn).toBeNull()

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: -5 })
    expect(store.getState().ordenes[0].cerradaEn).toBeNull()

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 1.5 })
    expect(store.getState().ordenes[0].cerradaEn).toBeNull()
  })

  it('chargeOrder no vuelve a cobrar una orden ya cerrada', async () => {
    await setupOrder()
    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 500 })

    store.chargeOrder('orden-1', { mozoId: 'mozo-2', propina: 900 })

    expect(store.getState().ordenes[0].cobro).toMatchObject({ mozoId: 'mozo-1', propina: 500 })
  })
})

describe('extras del administrador', () => {
  /** Crea una orden en la mesa 2 con 2 cafés (3600) y 1 medialuna (900). */
  async function setupOrder() {
    store = await loadStore()
    store.sendOrder('mesa-2', [
      { productoId: 'cafe-chico', cantidad: 2 },
      { productoId: 'medialuna-manteca', cantidad: 1 },
    ])
  }

  it('cancelOrderItem marca el pedido como cancelado y lo descuenta del total', async () => {
    await setupOrder()

    store.cancelOrderItem('orden-1', 'orden-1-p2')

    const orden = store.getState().ordenes[0]
    expect(orden.pedidos[1]).toMatchObject({ estado: 'cancelado' })
    expect(typeof orden.pedidos[1].canceladoEn).toBe('number')
    expect(getOrderTotal(orden)).toBe(3600)
  })

  it('cancelOrderItem ignora un pedido ya despachado', async () => {
    await setupOrder()
    store.dispatchOrderItems('orden-1', ['orden-1-p1'])

    store.cancelOrderItem('orden-1', 'orden-1-p1')

    expect(store.getState().ordenes[0].pedidos[0].estado).toBe('despachado')
  })

  it('cancelOrderItem ignora pedidos de una orden cerrada', async () => {
    await setupOrder()
    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 0 })

    store.cancelOrderItem('orden-1', 'orden-1-p1')

    expect(store.getState().ordenes[0].pedidos[0].estado).toBe('pendiente')
  })

  it('chargeOrder aplica un descuento al total cobrado', async () => {
    await setupOrder()

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 500, descuento: 900 })

    expect(store.getState().ordenes[0].cobro).toMatchObject({
      mozoId: 'mozo-1',
      propina: 500,
      descuento: 900,
      subtotal: 4500,
      total: 3600,
    })
  })

  it('chargeOrder rechaza un descuento negativo, no entero o mayor al subtotal', async () => {
    await setupOrder()

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 0, descuento: -100 })
    expect(store.getState().ordenes[0].cerradaEn).toBeNull()

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 0, descuento: 1.5 })
    expect(store.getState().ordenes[0].cerradaEn).toBeNull()

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 0, descuento: 5000 })
    expect(store.getState().ordenes[0].cerradaEn).toBeNull()
  })

  it('setSlaveTables marca las mesas esclavas de la principal', async () => {
    store = await loadStore()
    store.sendOrder('mesa-1', [{ productoId: 'cafe-chico', cantidad: 1 }])

    store.setSlaveTables('mesa-1', ['mesa-2', 'mesa-3'])

    const mesas = store.getState().mesas
    expect(mesas.find((mesa) => mesa.id === 'mesa-2').esclavaDe).toBe('mesa-1')
    expect(mesas.find((mesa) => mesa.id === 'mesa-3').esclavaDe).toBe('mesa-1')
    expect(mesas.find((mesa) => mesa.id === 'mesa-4').esclavaDe).toBeNull()
  })

  it('setSlaveTables vuelve a null las esclavas que ya no están en la lista', async () => {
    store = await loadStore()
    store.sendOrder('mesa-1', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.setSlaveTables('mesa-1', ['mesa-2', 'mesa-3'])

    store.setSlaveTables('mesa-1', ['mesa-3'])

    const mesas = store.getState().mesas
    expect(mesas.find((mesa) => mesa.id === 'mesa-2').esclavaDe).toBeNull()
    expect(mesas.find((mesa) => mesa.id === 'mesa-3').esclavaDe).toBe('mesa-1')
  })

  it('al cobrar la orden se liberan todas las mesas esclavas', async () => {
    store = await loadStore()
    store.sendOrder('mesa-1', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.setSlaveTables('mesa-1', ['mesa-2', 'mesa-3'])

    store.chargeOrder('orden-1', { mozoId: 'mozo-1', propina: 0 })

    const mesas = store.getState().mesas
    expect(mesas.find((mesa) => mesa.id === 'mesa-2').esclavaDe).toBeNull()
    expect(mesas.find((mesa) => mesa.id === 'mesa-3').esclavaDe).toBeNull()
  })

  it('setSlaveTables exige una orden activa en la principal', async () => {
    store = await loadStore()

    store.setSlaveTables('mesa-1', ['mesa-2'])

    expect(store.getState().mesas.find((mesa) => mesa.id === 'mesa-2').esclavaDe).toBeNull()
  })

  it('setSlaveTables no toma como esclava una mesa que ya tiene su propia orden', async () => {
    store = await loadStore()
    store.sendOrder('mesa-1', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.sendOrder('mesa-2', [{ productoId: 'medialuna-manteca', cantidad: 1 }])

    store.setSlaveTables('mesa-1', ['mesa-3', 'mesa-2'])

    const mesas = store.getState().mesas
    expect(mesas.find((mesa) => mesa.id === 'mesa-2').esclavaDe).toBeNull()
    expect(mesas.find((mesa) => mesa.id === 'mesa-3').esclavaDe).toBeNull()
  })

  it('addTable agrega una mesa nueva con id libre', async () => {
    store = await loadStore()

    store.addTable({ numero: 9, sillas: 4, fila: 3, columna: 3 })

    const mesas = store.getState().mesas
    expect(mesas).toHaveLength(9)
    expect(mesas[8]).toMatchObject({ id: 'mesa-9', numero: 9, sillas: 4, fila: 3, columna: 3, esclavaDe: null })
  })

  it('addTable rechaza un número repetido o una cantidad de sillas inválida', async () => {
    store = await loadStore()

    store.addTable({ numero: 1, sillas: 4, fila: 1, columna: 1 })
    store.addTable({ numero: 9, sillas: 0, fila: 1, columna: 1 })
    store.addTable({ numero: 9, sillas: 4, fila: 0, columna: 1 })

    expect(store.getState().mesas).toHaveLength(8)
  })

  it('updateTable cambia las sillas de una mesa y rechaza un número repetido', async () => {
    store = await loadStore()

    store.updateTable('mesa-2', { sillas: 6 })
    expect(store.getState().mesas.find((mesa) => mesa.id === 'mesa-2').sillas).toBe(6)

    store.updateTable('mesa-2', { numero: 3 })
    expect(store.getState().mesas.find((mesa) => mesa.id === 'mesa-2').numero).toBe(2)
  })

  it('dispatchOrderItems no revive pedidos cancelados', async () => {
    await setupOrder()
    store.cancelOrderItem('orden-1', 'orden-1-p2')

    store.dispatchOrderItems('orden-1')
    store.dispatchOrderItems('orden-1', ['orden-1-p2'])

    const pedidos = store.getState().ordenes[0].pedidos
    expect(pedidos[0].estado).toBe('despachado')
    expect(pedidos[1].estado).toBe('cancelado')
    expect(getOrderTotal(store.getState().ordenes[0])).toBe(3600)
  })

  it('removeOrderItem del último pedido libera las mesas esclavas', async () => {
    store = await loadStore()
    store.sendOrder('mesa-1', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.setSlaveTables('mesa-1', ['mesa-2'])

    store.removeOrderItem('orden-1', 'orden-1-p1')

    expect(store.getState().mesas.find((mesa) => mesa.id === 'mesa-2').esclavaDe).toBeNull()
  })

  it('sendOrder en una mesa esclava suma a la orden de la principal (no crea orden propia)', async () => {
    store = await loadStore()
    store.sendOrder('mesa-1', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.setSlaveTables('mesa-1', ['mesa-2'])

    const enviado = store.sendOrder('mesa-2', [{ productoId: 'cortado', cantidad: 1 }])

    expect(enviado).toBe(true)
    const state = store.getState()
    expect(state.ordenes).toHaveLength(1)
    expect(state.ordenes[0].mesaId).toBe('mesa-1')
    expect(state.ordenes[0].pedidos).toHaveLength(2)
  })

  it('removeTable elimina una mesa libre pero no una con orden activa ni una principal con esclavas', async () => {
    store = await loadStore()
    store.removeTable('mesa-8')
    expect(store.getState().mesas).toHaveLength(7)

    store.sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    store.removeTable('mesa-2')
    expect(store.getState().mesas.some((mesa) => mesa.id === 'mesa-2')).toBe(true)

    store.setSlaveTables('mesa-2', ['mesa-3'])
    store.removeTable('mesa-2')
    expect(store.getState().mesas.some((mesa) => mesa.id === 'mesa-2')).toBe(true)
  })
})
