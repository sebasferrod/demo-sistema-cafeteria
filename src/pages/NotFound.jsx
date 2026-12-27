/**
 * NotFound.jsx — se muestra cuando la ruta no existe.
 */
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="placeholder">
      <header className="page-header">
        <span className="page-header__icon" aria-hidden="true">
          🔍
        </span>
        <div>
          <p className="eyebrow">Error 404</p>
          <h1>Esta página no existe</h1>
        </div>
      </header>

      <p className="placeholder__intro">
        La dirección a la que llegaste no forma parte de la maqueta.
      </p>

      <Link to="/" className="back-link">
        ← Volver a la portada
      </Link>
    </div>
  )
}
