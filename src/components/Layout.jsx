/**
 * Layout.jsx — esqueleto común de todas las páginas.
 *
 * Se compone de tres franjas: menú superior, contenido y pie.
 * El contenido cambia según la ruta activa gracias a <Outlet />, que es
 * donde React Router dibuja la página hija correspondiente.
 */
import { Outlet } from 'react-router-dom'
import TopMenu from './TopMenu.jsx'

export default function Layout() {
  return (
    <div className="app-shell">
      <TopMenu />

      {/* <main> concentra el contenido de la página activa. */}
      <main className="app-main">
        <Outlet />
      </main>

      <footer className="app-footer">
        <p>
          Maqueta demostrativa · Los datos se guardan solo en este navegador (localStorage).
        </p>
      </footer>
    </div>
  )
}
