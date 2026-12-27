/**
 * AdminMockup.jsx — maqueta del cliente administrador (mostrador).
 *
 * Es la pantalla del local: a la izquierda la cola de pedidos pendientes por
 * antigüedad, a la derecha el mapa de mesas con su estado por color. Al
 * clickear una mesa ocupada o una tarjeta de la cola se abre el panel de la
 * orden a pantalla completa, donde se manda a preparar, se despacha y se
 * cobra con mozo y propina.
 *
 * Todo el estado operativo sale del store (localStorage); los datos del salón
 * (mesas y mozos) vienen de data/salon.json a través del estado inicial.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNow } from '../lib/useNow.js'
import { getActiveOrderForTable, getPendingQueue, getTableState } from '../orders.js'
import {
  chargeOrder,
  dispatchOrderItems,
  prepareOrderItems,
  useStore,
} from '../store.js'
import OrdersQueue from '../components/admin/OrdersQueue.jsx'
import OrderPanel from '../components/admin/OrderPanel.jsx'
import TableMap from '../components/admin/TableMap.jsx'
import '../../styles/admin.css'

export default function AdminMockup() {
  const state = useStore()

  // Hora actual actualizada cada segundo: hace avanzar los tiempos de espera.
  const now = useNow(1000)

  // Orden que se muestra en el panel (null = panel cerrado).
  const [selectedOrderId, setSelectedOrderId] = useState(null)

  // Índice mesa.id → mesa para mostrar el número de mesa en la cola y el panel.
  const mesasPorId = Object.fromEntries(state.mesas.map((mesa) => [mesa.id, mesa]))

  // Derivaciones: la cola y el estado de cada mesa salen de las órdenes.
  const cola = getPendingQueue(state.ordenes)
  const mesasEnMapa = state.mesas.map((mesa) => ({
    ...mesa,
    estado: getTableState(state.ordenes, mesa.id),
  }))

  const ordenSeleccionada =
    state.ordenes.find((orden) => orden.id === selectedOrderId) ?? null

  /** Click en una mesa del mapa: abre la orden activa si la tiene. */
  function handleSelectMesa(mesa) {
    const orden = getActiveOrderForTable(state.ordenes, mesa.id)
    if (orden) setSelectedOrderId(orden.id)
  }

  /** Confirma el cobro desde el panel: cierra la orden y cierra el panel. */
  function handleCharge(datosCobro) {
    if (!ordenSeleccionada) return
    chargeOrder(ordenSeleccionada.id, datosCobro)
    setSelectedOrderId(null)
  }

  const cuentasAbiertas = state.ordenes.filter((orden) => !orden.cerradaEn).length

  return (
    <div className="admin">
      <header className="admin-header">
        <div>
          <p className="eyebrow">Cliente administrador</p>
          <h1>Mostrador del local</h1>
          <p className="admin-header__meta">
            {state.salon.nombre} · {cuentasAbiertas}{' '}
            {cuentasAbiertas === 1 ? 'cuenta abierta' : 'cuentas abiertas'}
          </p>
        </div>

        <Link to="/" className="button button--ghost">
          Volver a la portada
        </Link>
      </header>

      <div className="admin-layout">
        <OrdersQueue
          cola={cola}
          mesasPorId={mesasPorId}
          now={now}
          onSelect={setSelectedOrderId}
        />

        <TableMap mesas={mesasEnMapa} onSelectMesa={handleSelectMesa} />
      </div>

      {ordenSeleccionada && (
        <OrderPanel
          orden={ordenSeleccionada}
          mesa={mesasPorId[ordenSeleccionada.mesaId]}
          mozos={state.mozos}
          onClose={() => setSelectedOrderId(null)}
          onPrepare={(pedidoIds) =>
            prepareOrderItems(ordenSeleccionada.id, pedidoIds)
          }
          onDispatch={(pedidoIds) =>
            dispatchOrderItems(ordenSeleccionada.id, pedidoIds)
          }
          onCharge={handleCharge}
        />
      )}
    </div>
  )
}
