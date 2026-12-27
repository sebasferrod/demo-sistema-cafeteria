/**
 * TopMenu.jsx — menú de navegación superior.
 *
 * Es el único lugar donde se definen los enlaces a las dos maquetas
 * (cliente consumidor y cliente administrador). Los enlaces usan <NavLink>,
 * que agrega la clase `nav-link--active` a la opción que corresponde a la
 * ruta actual, para resaltar dónde está el visitante.
 *
 * Además contiene el botón de tema y el comportamiento de ocultarse al bajar
 * (la clase `top-menu--hidden` corre la barra hacia arriba con CSS).
 */
import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { decisionMenu } from '../lib/scroll.js'
import { THEME_OSCURO } from '../lib/theme.js'
import { useTheme } from '../lib/useTheme.js'

/**
 * Enlaces del menú. Si se agrega otra maqueta, se suma acá y en App.jsx.
 * `shortLabel` es la etiqueta que se ve en celular (ver global.css): en
 * pantallas chicas la barra muestra "Consumidor" y "Administrador" para
 * entrar en una sola línea.
 */
const NAV_LINKS = [
  { to: '/consumidor', label: 'Cliente consumidor', shortLabel: 'Consumidor' },
  { to: '/administrador', label: 'Cliente administrador', shortLabel: 'Administrador' },
]

/** Clase CSS extra según si el enlace está activo o no. */
function navLinkClass({ isActive }) {
  return isActive ? 'nav-link nav-link--active' : 'nav-link'
}

export default function TopMenu() {
  // Tema global (claro/oscuro): el hook lee la preferencia y el botón la invierte.
  const { theme, toggleTheme } = useTheme()
  const esOscuro = theme === THEME_OSCURO
  const etiquetaTema = esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'

  // Al bajar, la barra se esconde para no tapar el contenido (en celular, la
  // sección del pedido); al subir vuelve. La decisión vive en src/lib/scroll.js.
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    let ultimoY = window.scrollY

    function handleScroll() {
      const actualY = window.scrollY
      const decision = decisionMenu(actualY, ultimoY)

      if (decision === 'mostrar') setVisible(true)
      else if (decision === 'ocultar') setVisible(false)

      ultimoY = actualY
    }

    // passive: true avisa al navegador que el listener no frena el scroll.
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header className={visible ? 'top-menu' : 'top-menu top-menu--hidden'}>
      <div className="top-menu__inner">
        {/* Marca: siempre vuelve a la portada. */}
        <Link to="/" className="brand" aria-label="Sistema de Cafetería — inicio">
          <span className="brand__icon" aria-hidden="true">
            ☕
          </span>
          {/* Escritorio: nombre completo + badge. Celular: solo "Cafetería". */}
          <span className="brand__name brand__name--long">Sistema de Cafetería</span>
          <span className="brand__name brand__name--short">Cafetería</span>
          <span className="brand__badge">maqueta</span>
        </Link>

        <nav className="top-menu__nav" aria-label="Maquetas del sistema">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={navLinkClass}
              aria-label={link.label}
              title={link.label}
            >
              <span className="nav-link__label nav-link__label--long">{link.label}</span>
              <span className="nav-link__label nav-link__label--short">{link.shortLabel}</span>
            </NavLink>
          ))}

          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={etiquetaTema}
            title={etiquetaTema}
          >
            <span aria-hidden="true">{esOscuro ? '☀️' : '🌙'}</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
