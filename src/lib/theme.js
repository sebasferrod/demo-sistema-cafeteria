/**
 * theme.js — modo claro / oscuro de la maqueta.
 *
 * Cómo funciona:
 *   - El tema se aplica cambiando el atributo `data-theme` del elemento <html>.
 *     Todo el cambio visual vive en el CSS (`:root[data-theme='dark']` en
 *     styles/global.css): los componentes no saben en qué tema están.
 *   - Por defecto sigue al sistema operativo del visitante
 *     (`prefers-color-scheme`). Si el visitante usa el botón del menú, su
 *     elección se guarda en localStorage y manda sobre el sistema.
 *   - Se usa una clave propia (`sistema-cafeteria-demo:tema`), separada del
 *     estado del local, para que "Reiniciar datos de la maqueta" no cambie
 *     el tema elegido.
 */

/** Clave de localStorage donde se guarda la elección manual del tema. */
export const THEME_KEY = 'sistema-cafeteria-demo:tema'

/** Valores posibles del tema. Se usan como `data-theme` en el <html>. */
export const THEME_CLARO = 'claro'
export const THEME_OSCURO = 'oscuro'

/** Devuelve localStorage, o null si no está disponible (tests, SSR, bloqueado). */
function getStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/**
 * Tema que prefiere el sistema operativo del visitante.
 * En Node (tests) o si el navegador no lo soporta, devuelve claro.
 */
export function getSystemTheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return THEME_CLARO
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? THEME_OSCURO
    : THEME_CLARO
}

/**
 * Tema con el que arranca la página:
 *   1. lo que el visitante eligió a mano (si es un valor válido), o
 *   2. la preferencia del sistema.
 */
export function getInitialTheme() {
  const storage = getStorage()
  try {
    const saved = storage?.getItem(THEME_KEY)
    if (saved === THEME_CLARO || saved === THEME_OSCURO) return saved
  } catch {
    // Si no se puede leer, seguimos con la preferencia del sistema.
  }
  return getSystemTheme()
}

/** Aplica el tema al documento: <html data-theme="claro|oscuro">. */
export function applyTheme(theme) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
}

/** Guarda la elección manual del visitante. */
export function saveTheme(theme) {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(THEME_KEY, theme)
  } catch {
    // Sin storage la elección dura lo que dure la pestaña.
  }
}
