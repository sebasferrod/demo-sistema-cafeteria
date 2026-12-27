/**
 * TopMenu.jsx — menú de navegación superior.
 *
 * Es el único lugar donde se definen los enlaces a las dos maquetas
 * (cliente consumidor y cliente administrador). Los enlaces usan <NavLink>,
 * que agrega la clase `nav-link--active` a la opción que corresponde a la
 * ruta actual, para resaltar dónde está el visitante.
 */
import { Link, NavLink } from 'react-router-dom'
import { THEME_OSCURO } from '../lib/theme.js'
import { useTheme } from '../lib/useTheme.js'

/** Enlaces del menú. Si se agrega otra maqueta, se suma acá y en App.jsx. */
const NAV_LINKS = [
  { to: '/consumidor', label: 'Cliente consumidor' },
  { to: '/administrador', label: 'Cliente administrador' },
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

  return (
    <header className="top-menu">
      <div className="top-menu__inner">
        {/* Marca: siempre vuelve a la portada. */}
        <Link to="/" className="brand">
          <span className="brand__icon" aria-hidden="true">
            ☕
          </span>
          <span>Sistema de Cafetería</span>
          <span className="brand__badge">maqueta</span>
        </Link>

        <nav className="top-menu__nav" aria-label="Maquetas del sistema">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkClass}>
              {link.label}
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
