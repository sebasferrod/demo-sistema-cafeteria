/**
 * Smoke tests del menú superior: enlaces a las dos maquetas y botón de tema.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import TopMenu from './TopMenu.jsx'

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

/** Renderiza el menú con un tema guardado opcional. */
function render() {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/']}>
      <TopMenu />
    </MemoryRouter>,
  )
}

let storage

beforeEach(() => {
  storage = createMemoryStorage()
  vi.stubGlobal('localStorage', storage)
  // Sin window.matchMedia el sistema no pide oscuro: arranca en claro.
  vi.stubGlobal('window', {})
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('TopMenu', () => {
  it('muestra los enlaces a las dos maquetas y el botón para pasar a modo oscuro', () => {
    const html = render()

    // Las etiquetas son cortas en todos los anchos.
    expect(html).toContain('>Consumidor<')
    expect(html).toContain('>Administrador<')
    expect(html).not.toContain('Cliente consumidor')
    expect(html).not.toContain('Cliente administrador')
    expect(html).toContain('Cambiar a modo oscuro')
    expect(html).toContain('🌙')
    // Arranca visible (la ocultación al bajar la maneja el efecto de scroll).
    expect(html).toContain('top-menu')
    expect(html).not.toContain('top-menu--hidden')
    // Marca: nombre completo en escritorio y "Cafetería" en celular.
    expect(html).toContain('Sistema de Cafetería')
    expect(html).toContain('brand__name--short')
    expect(html).toContain('>Cafetería<')
  })

  it('con el tema oscuro guardado el botón ofrece volver al modo claro', () => {
    storage.setItem('sistema-cafeteria-demo:tema', 'oscuro')

    const html = render()

    expect(html).toContain('Cambiar a modo claro')
    expect(html).toContain('☀️')
  })
})
