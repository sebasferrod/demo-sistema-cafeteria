/**
 * Smoke tests de la página del consumidor.
 *
 * No usan navegador: renderizan el componente a texto con
 * `renderToStaticMarkup` y verifican que la pantalla se arme con los datos
 * correctos. Es la forma más barata de detectar que un componente no monta.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import ConsumerMockup from './ConsumerMockup.jsx'
import { requestBill, resetState, sendOrder } from '../store.js'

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

/** Renderiza la página en la ruta indicada. */
function render(initialEntry) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ConsumerMockup />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createMemoryStorage())
  resetState()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ConsumerMockup', () => {
  it('sin ?mesa muestra el selector de mesa', () => {
    const html = render('/consumidor')

    expect(html).toContain('¿En qué mesa estás?')
    expect(html).toContain('Mesa 3')
  })

  it('con ?mesa=2 muestra el menú, el carrito vacío y la cabecera de la mesa', () => {
    const html = render('/consumidor?mesa=2')

    expect(html).toContain('Mesa 2')
    expect(html).toContain('Menú')
    expect(html).toContain('Café chico')
    expect(html).toContain('Tu pedido')
    expect(html).toContain('Todavía no elegiste productos')
    expect(html).toContain('mesa libre')
  })

  it('con una orden abierta muestra la cuenta, los pendientes y el total', () => {
    sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 2 }])

    const html = render('/consumidor?mesa=2')

    expect(html).toContain('Cuenta N° 1')
    expect(html).toContain('Pendientes')
    expect(html).toContain('2 × Café chico')
    expect(html).toContain('Pedir la cuenta')
    expect(html).toContain('Pagar con Mercado Pago (simulado)')
  })

  it('con la cuenta pedida avisa que no se pueden agregar más productos', () => {
    sendOrder('mesa-2', [{ productoId: 'cafe-chico', cantidad: 1 }])
    requestBill('orden-1')

    const html = render('/consumidor?mesa=2')

    expect(html).toContain('Cuenta solicitada')
    expect(html).toContain('La cuenta ya está pedida')
    expect(html).toContain('Pediste la cuenta')
  })
})
