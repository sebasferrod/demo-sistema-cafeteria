/**
 * TableMap.jsx — mapa de mesas del salón para el administrador.
 *
 * Cada mesa es un recuadro con su número, la cantidad de sillas y un color
 * según su estado ACTUAL, que se deriva de las órdenes (ver `getTableState`
 * en src/orders.js):
 *   - verde   libre
 *   - rojo    pedido sin atender
 *   - magenta pedido en preparación
 *   - cian    pedido despachado
 *   - ámbar   cuenta solicitada (lista para cobro)
 *
 * La posición de cada mesa en la grilla sale de `fila` y `columna` en
 * data/salon.json. Las mesas libres no son clickeables: no tienen orden que
 * mostrar.
 */
import {
  MESA_CUENTA_SOLICITADA,
  MESA_DESPACHADA,
  MESA_EN_PREPARACION,
  MESA_LIBRE,
  MESA_PENDIENTE,
} from '../../orders.js'

/** Texto legible para cada estado de mesa. */
const ESTADO_LABELS = {
  [MESA_LIBRE]: 'Libre',
  [MESA_PENDIENTE]: 'Pedido sin atender',
  [MESA_EN_PREPARACION]: 'En preparación',
  [MESA_DESPACHADA]: 'Despachado',
  [MESA_CUENTA_SOLICITADA]: 'Cuenta solicitada',
}

/** Orden en que se muestra la leyenda de colores. */
const ESTADOS_LEYENDA = [
  MESA_LIBRE,
  MESA_PENDIENTE,
  MESA_EN_PREPARACION,
  MESA_DESPACHADA,
  MESA_CUENTA_SOLICITADA,
]

export default function TableMap({ mesas, onSelectMesa }) {
  // Cantidad de columnas del salón: la mayor `columna` de las mesas.
  const columnas = Math.max(1, ...mesas.map((mesa) => mesa.columna ?? 1))

  return (
    <section className="table-map" aria-label="Mapa de mesas">
      <div className="table-map__legend" aria-label="Referencias de color">
        {ESTADOS_LEYENDA.map((estado) => (
          <span key={estado} className="legend-item">
            <span className={`legend-dot legend-dot--${estado}`} aria-hidden="true" />
            {ESTADO_LABELS[estado]}
          </span>
        ))}
      </div>

      {/* Grilla del salón: cada mesa se ubica con gridRow/gridColumn. */}
      <div
        className="table-map__grid"
        style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}
      >
        {mesas.map((mesa) => {
          const libre = mesa.estado === MESA_LIBRE

          return (
            <button
              key={mesa.id}
              type="button"
              className={`table-tile table-tile--${mesa.estado}`}
              style={{ gridRow: mesa.fila ?? 'auto', gridColumn: mesa.columna ?? 'auto' }}
              disabled={libre}
              onClick={() => onSelectMesa(mesa)}
              title={libre ? 'Mesa libre: no hay pedidos' : `Abrir la orden de la mesa ${mesa.numero}`}
            >
              <span className="table-tile__number">Mesa {mesa.numero}</span>
              <span className="table-tile__seats">{mesa.sillas} sillas</span>
              <span className="table-tile__state">{ESTADO_LABELS[mesa.estado]}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
