import { useEffect, useState } from 'react'
import {
  applyTheme,
  getInitialTheme,
  saveTheme,
  THEME_CLARO,
  THEME_OSCURO,
} from './theme.js'

/**
 * useTheme — hook que expone el tema actual y permite cambiarlo.
 *
 * - `theme` es 'claro' u 'oscuro'.
 * - `toggleTheme()` invierte el tema, lo aplica al <html> y lo guarda en
 *   localStorage (esa es la elección manual que manda sobre el sistema).
 * - El `useEffect` aplica el tema cada vez que cambia el estado; sin él, el
 *   atributo del <html> quedaría desactualizado respecto de React.
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => getInitialTheme())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  function toggleTheme() {
    const next = theme === THEME_OSCURO ? THEME_CLARO : THEME_OSCURO
    saveTheme(next)
    setTheme(next)
  }

  return { theme, toggleTheme }
}
