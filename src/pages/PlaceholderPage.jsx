/**
 * PlaceholderPage.jsx — plantilla compartida por las páginas que todavía
 * no tienen funcionalidad.
 *
 * Sirve para que los enlaces del menú superior no lleven a una página vacía:
 * muestra el título, un aviso de "próximamente", una lista de las funciones
 * que se van a implementar en esa maqueta y el estado del salón cargado en
 * el store (para comprobar que la base compartida ya está conectada).
 */
import { Link } from 'react-router-dom'
import { useStore } from '../store.js'

export default function PlaceholderPage({ icon, title, intro, features }) {
  const state = useStore()

  return (
    <div className="placeholder">
      <header className="page-header">
        <span className="page-header__icon" aria-hidden="true">
          {icon}
        </span>
        <div>
          <p className="eyebrow">Maqueta</p>
          <h1>{title}</h1>
        </div>
      </header>

      <p className="placeholder__intro">{intro}</p>

      <div className="placeholder__grid">
        <section className="placeholder__box">
          <h2>Qué va a incluir esta maqueta</h2>
          <ul className="checklist">
            {features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </section>

        <section className="placeholder__box">
          <h2>Estado del salón</h2>
          <p>Ya está cargado desde <code>data/salon.json</code> y disponible para las dos maquetas.</p>
          <dl className="datalist">
            <div>
              <dt>Local</dt>
              <dd>{state.salon.nombre}</dd>
            </div>
            <div>
              <dt>Mesas</dt>
              <dd>{state.mesas.length}</dd>
            </div>
            <div>
              <dt>Mozos</dt>
              <dd>{state.mozos.map((mozo) => mozo.nombre).join(', ')}</dd>
            </div>
            <div>
              <dt>Órdenes activas</dt>
              <dd>{state.ordenes.length}</dd>
            </div>
          </dl>
        </section>
      </div>

      <Link to="/" className="back-link">
        ← Volver a la portada
      </Link>
    </div>
  )
}
