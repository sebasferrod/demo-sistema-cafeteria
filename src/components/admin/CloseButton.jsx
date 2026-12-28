/**
 * CloseButton.jsx — botón para cerrar los paneles del administrador
 * (el panel de la orden y el editor del mapa).
 *
 * Se ve de una forma en escritorio y de otra en celular, con el mismo
 * marcado: en escritorio muestra el texto "Volver al mapa"; en celular
 * (≤ 640 px) el CSS oculta el texto y muestra una ✕ ubicada arriba a la
 * derecha del panel (ver `.panel-close` en styles/admin.css).
 *
 * El `aria-label` conserva siempre el texto completo para lectores de pantalla.
 */
export default function CloseButton({ onClick }) {
  return (
    <button
      type="button"
      className="button button--ghost panel-close"
      onClick={onClick}
      aria-label="Volver al mapa"
      title="Volver al mapa"
    >
      <span className="panel-close__text">Volver al mapa</span>
      <span className="panel-close__icon" aria-hidden="true">
        ✕
      </span>
    </button>
  )
}
