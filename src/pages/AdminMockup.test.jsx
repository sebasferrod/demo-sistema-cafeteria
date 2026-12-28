/**
 * Smoke tests de la página del administrador y de su panel de orden.
 *
 * Igual que en ConsumerMockup.test.jsx: sin navegador, con
 * `renderToStaticMarkup`, verificando que las pantallas se armen con los
 * datos y textos esperados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import AdminMockup from './AdminMockup.jsx'
import OrderPanel from '../components/admin/OrderPanel.jsx'
import {
  cancelOrderItem,
  dispatchOrderItems,
  getState,
  prepareOrderItems,
  resetState,
  sendOrder,
} from '../store.js'

/** localStorage falso, igual que en store.test.js. */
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

/** Normaliza los espacios no separables que usa Intl al formatear moneda. */
function normalizar(html) {
  return html.replace(/\u00a0/g, ' ')
}

/** Renderiza la página del administrador. */
function render() {
  return normalizar(
    renderToStaticMarkup(
      <MemoryRouter initialEntries={['/administrador']}>
        <AdminMockup />
      </MemoryRouter>,
    ),
  )
}

/** Renderiza el panel de la orden que está primera en el estado. */
function renderPanel(state) {
  const orden = state.ordenes[0]
  const mesa = state.mesas.find((item) => item.id === orden.mesaId)

  return normalizar(
    renderToStaticMarkup(
      <OrderPanel
        orden={orden}
        mesa={mesa}
        mozos={state.mozos}
        esclavas={[]}
        candidatas={state.mesas.filter((item) => item.id !== orden.mesaId)}
        onClose={() => {}}
        onPrepare={() => {}}
        onDispatch={() => {}}
        onCancelItem={() => {}}
        onAddItems={() => {}}
        onSetSlaves={() => {}}
        onCharge={() => {}}
      />,
    ),
  )
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createMemoryStorage())
  resetState()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AdminMockup', () => {
  it('sin pedidos muestra la cola vacía y todas las mesas libres', () => {
    const html = render()

    expect(html).toContain('Mostrador del local')
    expect(html).toContain('Cola de pedidos')
    expect(html).toContain('No hay pedidos pendientes')
    expect(html).toContain('Mesa 8')
    expect(html).toContain('Cuenta solicitada')
    expect(html).toContain('Editar mapa')
  })

  it('con un pedido pendiente muestra la tarjeta en la cola con mesa y número de orden', () => {
    sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 2 }])

    const html = render()

    expect(html).toContain('Mesa 2')
    expect(html).toContain('Orden N° 1')
    expect(html).toContain('2 × Café chico')
    expect(html).toContain('Espera')
    expect(html).toContain('Pedido sin atender')
    expect(html).not.toContain('No hay pedidos pendientes')
  })
})

describe('OrderPanel', () => {
  it('muestra pedidos agrupados, totales, extras y formulario de cobro con mozos', () => {
    sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 2 }])

    const html = renderPanel(getState())

    expect(html).toContain('Mesa 2 · Orden N° 1')
    expect(html).toContain('Pendientes')
    expect(html).toContain('2 × Café chico')
    expect(html).toContain('Mandar a preparar todo')
    expect(html).toContain('Marcar despachado todo')
    expect(html).toContain('Cancelar')
    expect(html).toContain('Agregar pedidos a la orden')
    expect(html).toContain('Mesas unidas')
    expect(html).toContain('Cobrar y liberar mesa')
    expect(html).toContain('panel-close')
    expect(html).toContain('aria-label="Volver al mapa"')
    expect(html).toContain('Propina (opcional)')
    expect(html).toContain('Descuento (opcional)')
    expect(html).toContain('Total a cobrar')
    expect(html).toContain('Lucía')
    expect(html).toContain('Martín')
    expect(html).toContain('Total acumulado de despachados')
    expect(html).toContain('Total de la cuenta')
    // Todo está pendiente: no hay despachados y el total de la cuenta es $ 3.600.
    expect(html).toContain('$ 0')
    expect(html).toContain('$ 3.600')
  })

  it('muestra el total acumulado solo de los despachados y el total de la cuenta aparte', () => {
    // 2 cafés (1800 c/u) + 1 cortado pendiente (2100)
    sendOrder('mesa-2', [
      { productoId: 'cafe-chico', cantidad: 2 },
      { productoId: 'cortado', cantidad: 1 },
    ])
    prepareOrderItems('orden-1', ['orden-1-p1'])
    dispatchOrderItems('orden-1', ['orden-1-p1'])

    const html = renderPanel(getState())

    expect(html).toContain('$ 3.600') // total acumulado de despachados
    expect(html).toContain('$ 5.700') // total de la cuenta (incluye el pendiente)
    expect(html).toContain('$ 2.100') // monto individual del pendiente
  })

  it('muestra los pedidos cancelados tachados y descontados del total', () => {
    sendOrder('mesa-2', [
      { productoId: 'cafe-chico', cantidad: 1 },
      { productoId: 'cortado', cantidad: 1 },
    ])
    cancelOrderItem('orden-1', 'orden-1-p2')

    const html = renderPanel(getState())

    expect(html).toContain('Cancelados')
    expect(html).toContain('order-item--cancelled')
    // Queda solo el café: $ 1.800 en la cuenta (sin el cortado de $ 2.100).
    expect(html).toContain('$ 1.800')
  })
})
