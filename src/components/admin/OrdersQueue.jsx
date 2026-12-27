/**
 * OrdersQueue.jsx — cola de pedidos pendientes del costado izquierdo.
 *
 * Muestra una tarjeta por cada pedido pendiente (los arma `getPendingQueue`
 * en src/orders.js), ordenadas por antigüedad: la que espera hace más tiempo
 * va arriba. Cada tarjeta indica mesa, número de orden, hora del pedido y
 * tiempo de espera; el tiempo se recalcula cada segundo porque `now` llega
 * como prop desde `useNow`.
 *
 * Cuando un pedido se despacha deja de estar pendiente, así que la próxima
 * vez que cambia el estado del store desaparece de la cola.
 */
import { formatClockTime, formatElapsed } from '../../lib/format.js'

export default function OrdersQueue({ cola, mesasPorId, now, onSelect }) {
  return (
    <aside className="queue" aria-label="Cola de pedidos pendientes">
      <h2 className="queue__title">
        Cola de pedidos <span className="queue__count">{cola.length}</span>
      </h2>

      {cola.length === 0 ? (
        <p className="queue__empty">No hay pedidos pendientes.</p>
      ) : (
        <ul className="queue__list">
          {cola.map(({ orden, pedido }) => {
            const mesa = mesasPorId[orden.mesaId]

            return (
              <li key={pedido.id}>
                <button
                  type="button"
                  className="queue-card"
                  onClick={() => onSelect(orden.id)}
                >
                  <span className="queue-card__top">
                    <span className="queue-card__mesa">Mesa {mesa?.numero ?? '?'}</span>
                    <span className="queue-card__orden">Orden N° {orden.numero}</span>
                  </span>

                  <span className="queue-card__pedido">
                    {pedido.cantidad} × {pedido.nombre}
                  </span>

                  <span className="queue-card__meta">
                    <span>Hora {formatClockTime(pedido.agregadoEn)}</span>
                    <span aria-hidden="true">·</span>
                    <span>Espera {formatElapsed(pedido.agregadoEn, now)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
