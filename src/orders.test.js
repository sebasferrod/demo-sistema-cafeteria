/**
 * Tests del modelo de órdenes (src/orders.js).
 *
 * Son funciones puras: reciben datos y devuelven datos, sin localStorage
 * ni React. Por eso se testean fácil y rápido.
 */
import { describe, expect, it } from 'vitest'
import {
  MESA_CUENTA_SOLICITADA,
  MESA_DESPACHADA,
  MESA_EN_PREPARACION,
  MESA_LIBRE,
  MESA_PENDIENTE,
  ORDEN_CANCELADA,
  PEDIDO_CANCELADO,
  PEDIDO_DESPACHADO,
  PEDIDO_EN_PREPARACION,
  PEDIDO_PENDIENTE,
  buildPedidos,
  getActiveOrderForTable,
  getDispatchedTotal,
  getMasterTableId,
  getOrderState,
  getOrderTotal,
  getPendingQueue,
  getProducto,
  getSlaveTables,
  getTableState,
  hasStartedItems,
  isOrderCancelable,
  isOrderEditable,
  isPedidoCancelable,
  isPedidoEditable,
} from './orders.js'

/** Orden de ejemplo con los pedidos que se le pasen. */
function makeOrder({ pedidos = [], ...rest }) {
  return {
    id: 'orden-1',
    numero: 1,
    mesaId: 'mesa-1',
    pedidos,
    creadaEn: 1000,
    cuentaSolicitada: false,
    cuentaSolicitadaEn: null,
    cerradaEn: null,
    secuenciaPedidos: pedidos.length,
    ...rest,
  }
}

describe('catálogo', () => {
  it('encuentra un producto por id y devuelve undefined si no existe', () => {
    expect(getProducto('cafe-chico')).toMatchObject({ nombre: 'Café chico', precio: 1800 })
    expect(getProducto('no-existe')).toBeUndefined()
  })
})

describe('buildPedidos', () => {
  it('arma pedidos pendientes con nombre y precio copiados del catálogo', () => {
    const { pedidos, secuenciaPedidos } = buildPedidos({
      ordenId: 'orden-1',
      cartItems: [
        { productoId: 'cafe-chico', cantidad: 2 },
        { productoId: 'medialuna-manteca', cantidad: 1 },
      ],
      ahora: 5000,
    })

    expect(pedidos).toHaveLength(2)
    expect(pedidos[0]).toMatchObject({
      id: 'orden-1-p1',
      productoId: 'cafe-chico',
      nombre: 'Café chico',
      precioUnitario: 1800,
      cantidad: 2,
      requierePreparacion: true,
      estado: PEDIDO_PENDIENTE,
      agregadoEn: 5000,
    })
    expect(pedidos[1]).toMatchObject({
      id: 'orden-1-p2',
      productoId: 'medialuna-manteca',
      requierePreparacion: false,
    })
    expect(secuenciaPedidos).toBe(2)
  })

  it('continúa la secuencia de ids cuando la orden ya tiene pedidos', () => {
    const { pedidos, secuenciaPedidos } = buildPedidos({
      ordenId: 'orden-1',
      cartItems: [{ productoId: 'cafe-chico', cantidad: 1 }],
      ahora: 6000,
      secuenciaInicial: 4,
    })

    expect(pedidos[0].id).toBe('orden-1-p5')
    expect(secuenciaPedidos).toBe(5)
  })

  it('rechaza un producto que no está en el catálogo', () => {
    expect(() =>
      buildPedidos({ ordenId: 'orden-1', cartItems: [{ productoId: 'inventado', cantidad: 1 }], ahora: 1 }),
    ).toThrow(/inventado/)
  })
})

describe('getOrderTotal', () => {
  it('suma precio unitario por cantidad', () => {
    const orden = makeOrder({
      pedidos: [
        { precioUnitario: 1800, cantidad: 2 },
        { precioUnitario: 900, cantidad: 3 },
      ],
    })
    expect(getOrderTotal(orden)).toBe(1800 * 2 + 900 * 3)
  })

  it('una orden sin pedidos totaliza cero', () => {
    expect(getOrderTotal(makeOrder({ pedidos: [] }))).toBe(0)
  })
})

describe('getDispatchedTotal', () => {
  it('suma solo los pedidos despachados', () => {
    const orden = makeOrder({
      pedidos: [
        { estado: PEDIDO_DESPACHADO, precioUnitario: 1800, cantidad: 2 },
        { estado: PEDIDO_DESPACHADO, precioUnitario: 900, cantidad: 2 },
        { estado: PEDIDO_EN_PREPARACION, precioUnitario: 2100, cantidad: 1 },
        { estado: PEDIDO_PENDIENTE, precioUnitario: 3200, cantidad: 1 },
      ],
    })

    expect(getDispatchedTotal(orden)).toBe(1800 * 2 + 900 * 2)
  })

  it('una orden sin pedidos despachados totaliza cero', () => {
    const orden = makeOrder({
      pedidos: [{ estado: PEDIDO_PENDIENTE, precioUnitario: 1800, cantidad: 1 }],
    })
    expect(getDispatchedTotal(orden)).toBe(0)
  })
})

describe('getOrderState', () => {
  it('está pendiente si algún pedido sigue pendiente', () => {
    const orden = makeOrder({
      pedidos: [
        { estado: PEDIDO_EN_PREPARACION },
        { estado: PEDIDO_PENDIENTE },
      ],
    })
    expect(getOrderState(orden)).toBe('pendiente')
  })

  it('está en preparación si no hay pendientes y alguno se prepara', () => {
    const orden = makeOrder({
      pedidos: [
        { estado: PEDIDO_DESPACHADO },
        { estado: PEDIDO_EN_PREPARACION },
      ],
    })
    expect(getOrderState(orden)).toBe('en_preparacion')
  })

  it('está despachada si todos los pedidos se despacharon', () => {
    const orden = makeOrder({
      pedidos: [{ estado: PEDIDO_DESPACHADO }, { estado: PEDIDO_DESPACHADO }],
    })
    expect(getOrderState(orden)).toBe('despachada')
  })

  it('cuenta solicitada manda sobre el estado de los pedidos', () => {
    const orden = makeOrder({
      pedidos: [{ estado: PEDIDO_PENDIENTE }],
      cuentaSolicitada: true,
    })
    expect(getOrderState(orden)).toBe('cuenta_solicitada')
  })

  it('una orden sin pedidos queda pendiente', () => {
    expect(getOrderState(makeOrder({ pedidos: [] }))).toBe('pendiente')
  })

  it('cerrada manda sobre todo lo demás', () => {
    const orden = makeOrder({
      pedidos: [{ estado: PEDIDO_PENDIENTE }],
      cuentaSolicitada: true,
      cerradaEn: 9000,
    })
    expect(getOrderState(orden)).toBe('cerrada')
  })
})

describe('editabilidad', () => {
  const pedidoPendiente = { id: 'orden-1-p1', estado: PEDIDO_PENDIENTE }
  const pedidoEnPreparacion = { id: 'orden-1-p2', estado: PEDIDO_EN_PREPARACION }

  it('un pedido pendiente de una orden abierta es editable', () => {
    const orden = makeOrder({ pedidos: [pedidoPendiente] })
    expect(isPedidoEditable(orden, pedidoPendiente)).toBe(true)
  })

  it('un pedido en preparación ya no es editable', () => {
    const orden = makeOrder({ pedidos: [pedidoEnPreparacion] })
    expect(isPedidoEditable(orden, pedidoEnPreparacion)).toBe(false)
  })

  it('con la cuenta pedida o la orden cerrada no se edita nada', () => {
    const conCuenta = makeOrder({ pedidos: [pedidoPendiente], cuentaSolicitada: true })
    const cerrada = makeOrder({ pedidos: [pedidoPendiente], cerradaEn: 9000 })

    expect(isOrderEditable(conCuenta)).toBe(false)
    expect(isOrderEditable(cerrada)).toBe(false)
    expect(isPedidoEditable(conCuenta, pedidoPendiente)).toBe(false)
    expect(isPedidoEditable(cerrada, pedidoPendiente)).toBe(false)
  })
})

describe('getTableState', () => {
  it('devuelve libre si la mesa no tiene orden abierta', () => {
    expect(getTableState([], 'mesa-1')).toBe(MESA_LIBRE)
    const cerrada = makeOrder({ cerradaEn: 5000 })
    expect(getTableState([cerrada], 'mesa-1')).toBe(MESA_LIBRE)
  })

  it('devuelve pendiente, en_preparacion o despachada según los pedidos', () => {
    const pendiente = makeOrder({
      pedidos: [{ estado: PEDIDO_PENDIENTE }],
    })
    const enPreparacion = makeOrder({
      pedidos: [{ estado: PEDIDO_EN_PREPARACION }],
    })
    const despachada = makeOrder({
      pedidos: [{ estado: PEDIDO_DESPACHADO }],
    })

    expect(getTableState([pendiente], 'mesa-1')).toBe(MESA_PENDIENTE)
    expect(getTableState([enPreparacion], 'mesa-1')).toBe(MESA_EN_PREPARACION)
    expect(getTableState([despachada], 'mesa-1')).toBe(MESA_DESPACHADA)
  })

  it('devuelve cuenta_solicitada cuando el cliente pidió la cuenta', () => {
    const orden = makeOrder({
      pedidos: [{ estado: PEDIDO_DESPACHADO }],
      cuentaSolicitada: true,
    })
    expect(getTableState([orden], 'mesa-1')).toBe(MESA_CUENTA_SOLICITADA)
  })

  it('solo mira la mesa consultada', () => {
    const otraMesa = makeOrder({ mesaId: 'mesa-2', pedidos: [{ estado: PEDIDO_PENDIENTE }] })
    expect(getTableState([otraMesa], 'mesa-1')).toBe(MESA_LIBRE)
  })
})

describe('getPendingQueue', () => {
  it('lista solo pedidos pendientes de órdenes abiertas, del más antiguo al más reciente', () => {
    const orden1 = makeOrder({
      id: 'orden-1',
      pedidos: [
        { id: 'orden-1-p1', estado: PEDIDO_PENDIENTE, agregadoEn: 3000 },
        { id: 'orden-1-p2', estado: PEDIDO_EN_PREPARACION, agregadoEn: 1000 },
      ],
    })
    const orden2 = makeOrder({
      id: 'orden-2',
      numero: 2,
      mesaId: 'mesa-2',
      pedidos: [{ id: 'orden-2-p1', estado: PEDIDO_PENDIENTE, agregadoEn: 1000 }],
    })
    const ordenCerrada = makeOrder({
      id: 'orden-3',
      numero: 3,
      mesaId: 'mesa-3',
      pedidos: [{ id: 'orden-3-p1', estado: PEDIDO_PENDIENTE, agregadoEn: 500 }],
      cerradaEn: 9000,
    })

    const cola = getPendingQueue([orden1, orden2, ordenCerrada])

    expect(cola.map((item) => item.pedido.id)).toEqual(['orden-2-p1', 'orden-1-p1'])
    expect(cola[0].orden.id).toBe('orden-2')
  })

  it('devuelve una cola vacía si no hay pedidos pendientes', () => {
    const orden = makeOrder({ pedidos: [{ id: 'orden-1-p1', estado: PEDIDO_DESPACHADO, agregadoEn: 1000 }] })
    expect(getPendingQueue([orden])).toEqual([])
  })
})

describe('pedidos cancelados', () => {
  it('un pedido cancelado no cuenta para los totales ni para el estado de la orden', () => {
    const orden = makeOrder({
      pedidos: [
        { estado: PEDIDO_DESPACHADO, precioUnitario: 1800, cantidad: 1 },
        { estado: PEDIDO_CANCELADO, precioUnitario: 3200, cantidad: 1 },
      ],
    })

    expect(getOrderTotal(orden)).toBe(1800)
    expect(getDispatchedTotal(orden)).toBe(1800)
    expect(getOrderState(orden)).toBe('despachada')
  })

  it('si todos los pedidos se cancelaron, la orden no tiene nada por atender', () => {
    const orden = makeOrder({ pedidos: [{ estado: PEDIDO_CANCELADO }] })
    expect(getOrderState(orden)).toBe('despachada')
  })

  it('solo se puede cancelar lo que todavía no se despachó', () => {
    expect(isPedidoCancelable({ estado: PEDIDO_PENDIENTE })).toBe(true)
    expect(isPedidoCancelable({ estado: PEDIDO_EN_PREPARACION })).toBe(true)
    expect(isPedidoCancelable({ estado: PEDIDO_DESPACHADO })).toBe(false)
    expect(isPedidoCancelable({ estado: PEDIDO_CANCELADO })).toBe(false)
  })
})

describe('consumo iniciado y cancelación de la orden', () => {
  it('hasStartedItems es true solo si hay pedidos en preparación o despachados', () => {
    expect(hasStartedItems(makeOrder({ pedidos: [{ estado: PEDIDO_PENDIENTE }] }))).toBe(false)
    expect(hasStartedItems(makeOrder({ pedidos: [{ estado: PEDIDO_EN_PREPARACION }] }))).toBe(true)
    expect(hasStartedItems(makeOrder({ pedidos: [{ estado: PEDIDO_DESPACHADO }] }))).toBe(true)
    expect(hasStartedItems(makeOrder({ pedidos: [{ estado: PEDIDO_CANCELADO }] }))).toBe(false)
  })

  it('isOrderCancelable exige pendientes y que nada haya empezado a prepararse', () => {
    const pendiente = makeOrder({ pedidos: [{ estado: PEDIDO_PENDIENTE }] })
    expect(isOrderCancelable(pendiente)).toBe(true)

    const conCancelado = makeOrder({
      pedidos: [{ estado: PEDIDO_PENDIENTE }, { estado: PEDIDO_CANCELADO }],
    })
    expect(isOrderCancelable(conCancelado)).toBe(true)

    expect(
      isOrderCancelable(
        makeOrder({
          pedidos: [{ estado: PEDIDO_PENDIENTE }, { estado: PEDIDO_EN_PREPARACION }],
        }),
      ),
    ).toBe(false)
    expect(
      isOrderCancelable(makeOrder({ pedidos: [{ estado: PEDIDO_DESPACHADO }] })),
    ).toBe(false)
    expect(
      isOrderCancelable(makeOrder({ pedidos: [{ estado: PEDIDO_CANCELADO }] })),
    ).toBe(false)
    expect(
      isOrderCancelable(
        makeOrder({ pedidos: [{ estado: PEDIDO_PENDIENTE }], cuentaSolicitada: true }),
      ),
    ).toBe(false)
    expect(
      isOrderCancelable(makeOrder({ pedidos: [{ estado: PEDIDO_PENDIENTE }], cerradaEn: 100 })),
    ).toBe(false)
  })

  it('getOrderState devuelve cancelada si la orden tiene canceladaEn', () => {
    const orden = makeOrder({
      pedidos: [{ estado: PEDIDO_PENDIENTE }],
      canceladaEn: 500,
      cerradaEn: 500,
    })
    expect(getOrderState(orden)).toBe(ORDEN_CANCELADA)
  })
})

describe('mesas esclavas', () => {
  const mesas = [
    { id: 'mesa-1', numero: 1, esclavaDe: null },
    { id: 'mesa-2', numero: 2, esclavaDe: 'mesa-1' },
    { id: 'mesa-3', numero: 3, esclavaDe: null },
  ]

  it('getMasterTableId devuelve la principal o la misma mesa si no es esclava', () => {
    expect(getMasterTableId(mesas, 'mesa-2')).toBe('mesa-1')
    expect(getMasterTableId(mesas, 'mesa-3')).toBe('mesa-3')
    expect(getMasterTableId(mesas, 'mesa-x')).toBe('mesa-x')
  })

  it('getSlaveTables lista las esclavas de una mesa principal', () => {
    expect(getSlaveTables(mesas, 'mesa-1').map((mesa) => mesa.id)).toEqual(['mesa-2'])
    expect(getSlaveTables(mesas, 'mesa-3')).toEqual([])
  })

  it('una esclava toma el estado de su principal aunque no tenga pedidos propios', () => {
    const orden = makeOrder({
      mesaId: 'mesa-1',
      pedidos: [{ estado: PEDIDO_PENDIENTE }],
    })
    expect(getTableState([orden], 'mesa-2', mesas)).toBe(MESA_PENDIENTE)
  })

  it('si la principal está libre, la esclava también', () => {
    expect(getTableState([], 'mesa-2', mesas)).toBe(MESA_LIBRE)
  })
})

describe('getActiveOrderForTable', () => {
  it('devuelve la orden abierta de la mesa e ignora las cerradas y las de otras mesas', () => {
    const cerrada = makeOrder({ id: 'orden-1', numero: 1, mesaId: 'mesa-1', cerradaEn: 100 })
    const abierta = makeOrder({ id: 'orden-2', numero: 2, mesaId: 'mesa-1' })
    const otraMesa = makeOrder({ id: 'orden-3', numero: 3, mesaId: 'mesa-2' })

    expect(getActiveOrderForTable([cerrada, abierta, otraMesa], 'mesa-1')).toBe(abierta)
  })

  it('devuelve null si la mesa no tiene orden abierta', () => {
    const cerrada = makeOrder({ cerradaEn: 100 })
    expect(getActiveOrderForTable([cerrada], 'mesa-1')).toBeNull()
    expect(getActiveOrderForTable([], 'mesa-1')).toBeNull()
  })
})
