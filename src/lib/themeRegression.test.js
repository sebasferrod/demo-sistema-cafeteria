/**
 * Tests de regresión del modo oscuro.
 *
 * A diferencia de theme.test.js (que prueba la lógica con stubs), estos
 * tests leen los CSS reales y verifican que:
 *   - el selector del bloque oscuro coincida con lo que escribe applyTheme;
 *   - toda variable usada esté definida en :root y las de color también en
 *     el bloque oscuro;
 *   - no queden colores hardcodeados fuera de los bloques de variables;
 *   - los badges y las mesas tengan contraste suficiente en ambos temas;
 *   - reiniciar los datos del local no borre el tema elegido.
 */
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEME_KEY, THEME_OSCURO, applyTheme } from './theme.js'

const leerCss = (archivo) =>
  readFileSync(new URL(`../../styles/${archivo}`, import.meta.url), 'utf8')

const globalCss = leerCss('global.css')
const allCss = ['global.css', 'orders.css', 'consumer.css', 'admin.css']
  .map(leerCss)
  .join('\n')

/** Extrae el contenido de un bloque CSS cuyo selector matchea `regex`. */
const extraerBloque = (css, regex) => (css.match(regex) || [])[1] || ''

const bloqueRoot = extraerBloque(globalCss, /:root\s*\{([\s\S]*?)\}/)

/** Bloque oscuro para un valor concreto de data-theme. */
function bloqueOscuro(valor) {
  const escapado = valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return extraerBloque(
    globalCss,
    new RegExp(`:root\\[data-theme=['"]?${escapado}['"]?\\]\\s*\\{([\\s\\S]*?)\\}`),
  )
}

/** Convierte el contenido de un bloque en un Map variable → valor. */
const variablesDe = (bloque) =>
  new Map(
    [...bloque.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  )

/** Valor que applyTheme escribe realmente en <html data-theme="...">. */
function valorOscuroEnRuntime() {
  const doc = { documentElement: { dataset: {} } }
  vi.stubGlobal('document', doc)
  applyTheme(THEME_OSCURO)
  return doc.documentElement.dataset.theme
}

/** Luminancia relativa de un color #rrggbb (fórmula WCAG). */
function luminancia(hex) {
  const canales = hex
    .slice(1)
    .match(/../g)
    .map((par) => parseInt(par, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * canales[0] + 0.7152 * canales[1] + 0.0722 * canales[2]
}

/** Relación de contraste WCAG entre dos colores #rrggbb. */
function contraste(a, b) {
  const x = luminancia(a)
  const y = luminancia(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('CSS del modo oscuro', () => {
  it('el bloque oscuro coincide con el data-theme que escribe applyTheme', () => {
    const valor = valorOscuroEnRuntime()
    const bloque = bloqueOscuro(valor)

    expect(bloque, `global.css no tiene :root[data-theme='${valor}']`).not.toBe('')
    expect(bloque).toMatch(/color-scheme:\s*dark/)
  })

  it('toda variable usada está en :root y toda --color-* también en el bloque oscuro', () => {
    const valor = valorOscuroEnRuntime()
    const definidasRoot = variablesDe(bloqueRoot)
    const definidasOscuro = variablesDe(bloqueOscuro(valor))
    const usadas = [
      ...new Set([...allCss.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1])),
    ]

    for (const variable of usadas) {
      expect(definidasRoot.has(variable), `${variable} falta en :root`).toBe(true)
      if (variable.startsWith('--color-')) {
        expect(
          definidasOscuro.has(variable),
          `${variable} falta en el bloque oscuro`,
        ).toBe(true)
      }
    }
  })

  it('no hay colores hardcodeados fuera de los bloques de variables (salvo sombras)', () => {
    const sinBloques = allCss
      .replace(/:root\s*\{[\s\S]*?\}/gs, '')
      .replace(/:root\[data-theme[^\]]*\]\s*\{[\s\S]*?\}/gs, '')

    const ofensores = sinBloques
      .split('\n')
      .map((linea) => linea.trim())
      .filter(
        (linea) =>
          /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(linea) &&
          !/^box-shadow\s*:/.test(linea),
      )

    expect(ofensores).toEqual([])
  })

  it('badges y colores de mesa tienen contraste suficiente en ambos temas', () => {
    const valor = valorOscuroEnRuntime()
    const temas = {
      claro: variablesDe(bloqueRoot),
      oscuro: variablesDe(bloqueOscuro(valor)),
    }
    const paresBadges = [
      ['pendiente', '--color-error-fondo', '--color-error-texto'],
      ['en_preparacion', '--color-preparacion-fondo', '--color-preparacion-texto'],
      ['despachada', '--color-despachada-fondo', '--color-despachada-texto'],
      ['cuenta_solicitada', '--color-aviso-fondo', '--color-aviso-texto'],
      ['cerrada', '--color-neutro-fondo', '--color-neutro-texto'],
    ]
    const coloresMesa = [
      '--color-mesa-libre',
      '--color-mesa-pendiente',
      '--color-mesa-preparacion',
      '--color-mesa-despachada',
      '--color-mesa-cuenta',
    ]

    for (const [nombreTema, vars] of Object.entries(temas)) {
      const valorVar = (nombre) => vars.get(nombre) ?? variablesDe(bloqueRoot).get(nombre)

      for (const [badge, fondo, texto] of paresBadges) {
        expect(
          contraste(valorVar(fondo), valorVar(texto)),
          `${nombreTema}/${badge}`,
        ).toBeGreaterThanOrEqual(4.5)
      }

      for (const mesa of coloresMesa) {
        expect(
          contraste(valorVar('--color-sobre-color'), valorVar(mesa)),
          `${nombreTema}/${mesa}`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

describe('interacción con el store', () => {
  it('resetState borra los datos del local pero conserva el tema guardado', async () => {
    const data = new Map()
    const storage = {
      getItem: (k) => (data.has(k) ? data.get(k) : null),
      setItem: (k, v) => data.set(k, String(v)),
      removeItem: (k) => data.delete(k),
    }
    vi.stubGlobal('localStorage', storage)
    vi.resetModules()

    const { STORAGE_KEY, resetState } = await import('../store.js')
    const { saveTheme } = await import('./theme.js')

    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1 }))
    saveTheme(THEME_OSCURO)

    resetState()

    expect(storage.getItem(THEME_KEY)).toBe(THEME_OSCURO)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })
})
