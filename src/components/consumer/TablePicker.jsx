/**
 * TablePicker.jsx — selector de mesa.
 *
 * En el local real, cada mesa tiene su QR que abre la página con `?mesa=N`.
 * En la maqueta, para poder probar cualquier mesa desde la portada, este
 * componente lista las mesas del salón. Las que tienen una cuenta abierta
 * aparecen marcadas.
 */
export default function TablePicker({ mesas, onSelect }) {
  return (
    <div className="table-picker">
      <header className="page-header">
        <span className="page-header__icon" aria-hidden="true">
          📱
        </span>
        <div>
          <p className="eyebrow">Cliente consumidor</p>
          <h1>¿En qué mesa estás?</h1>
        </div>
      </header>

      <p className="placeholder__intro">
        En el local real, cada mesa tiene un QR que abre esta página con su número. Para
        recorrer la maqueta, elegí una mesa (o abrí <code>/#/consumidor?mesa=3</code>):
      </p>

      <ul className="table-grid">
        {mesas.map((mesa) => (
          <li key={mesa.id}>
            <button
              type="button"
              className="table-button"
              onClick={() => onSelect(mesa)}
            >
              <span className="table-button__number">{mesa.numero}</span>
              <span className="table-button__label">Mesa {mesa.numero}</span>
              <span className="table-button__seats">{mesa.sillas} sillas</span>
              {mesa.ocupada && <span className="tag tag--ready">Cuenta abierta</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
