/**
 * AdminMockup.jsx — maqueta del cliente administrador (mostrador).
 *
 * Es la pantalla del local: a la izquierda la cola de pedidos pendientes por
 * antigüedad, a la derecha el mapa de mesas con su estado por color. Al
 * clickear una mesa ocupada (o una mesa esclava, que abre la orden de su
 * principal) o una tarjeta de la cola se abre el panel de la orden a pantalla
 * completa, donde se manda a preparar, se despacha, se cancela, se agregan
 * pedidos, se unen mesas y se cobra con mozo, propina y descuento.
 *
 * El botón "Editar mapa" abre el editor de mesas (número, sillas y posición).
 *
 * Todo el estado operativo sale del store (localStorage); los datos del salón
 * (mesas y mozos) vienen de data/salon.json a través del estado inicial.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNow } from '../lib/useNow.js'
import {
  getActiveOrderForTable,
  getMasterTableId,
  getPendingQueue,
  getSlaveTables,
  getTableState,
} from '../orders.js'
import {
  addTable,
  cancelOrderItem,
  chargeOrder,
  dispatchOrderItems,
  prepareOrderItems,
  removeTable,
  sendOrder,
  setSlaveTables,
  updateTable,
  useStore,
} from '../store.js'
import OrdersQueue from '../components/admin/OrdersQueue.jsx'
import OrderPanel from '../components/admin/OrderPanel.jsx'
import TableEditor from '../components/admin/TableEditor.jsx'
import TableMap from '../components/admin/TableMap.jsx'
import '../../styles/admin.css'

export default function AdminMockup() {
  const state = useStore()

  // Hora actual actualizada cada segundo: hace avanzar los tiempos de espera.
  const now = useNow(1000)

  // Orden que se muestra en el panel (null = panel cerrado).
  const [selectedOrderId, setSelectedOrderId] = useState(null)

  // Editor del mapa abierto o cerrado.
  const [editorOpen, setEditorOpen] = useState(false)

  // Índice mesa.id → mesa para mostrar el número de mesa en la cola y el panel.
  const mesasPorId = Object.fromEntries(state.mesas.map((mesa) => [mesa.id, mesa]))

  // Derivaciones: la cola y el estado de cada mesa salen de las órdenes.
  // Para las mesas esclavas, getTableState usa el estado de su principal.
  const cola = getPendingQueue(state.ordenes)
  const mesasEnMapa = state.mesas.map((mesa) => ({
    ...mesa,
    estado: getTableState(state.ordenes, mesa.id, state.mesas),
  }))

  const ordenSeleccionada =
    state.ordenes.find((orden) => orden.id === selectedOrderId) ?? null

  // Mesas esclavas actuales de la orden abierta...
  const esclavas = ordenSeleccionada
    ? getSlaveTables(state.mesas, ordenSeleccionada.mesaId)
    : []

  // ...y mesas que todavía se podrían unir: sin orden activa, sin esclavas
  // propias y que no estén tomadas por otra principal con orden abierta.
  const candidatas = ordenSeleccionada
    ? state.mesas.filter((mesa) => {
        if (mesa.id === ordenSeleccionada.mesaId) return false
        if (esclavas.some((esclava) => esclava.id === mesa.id)) return false
        if (getActiveOrderForTable(state.ordenes, mesa.id)) return false
        if (getSlaveTables(state.mesas, mesa.id).length > 0) return false
        if (
          mesa.esclavaDe &&
          mesa.esclavaDe !== ordenSeleccionada.mesaId &&
          getActiveOrderForTable(state.ordenes, mesa.esclavaDe)
        ) {
          return false
        }
        return true
      })
    : []

  /** Click en una mesa del mapa: abre la orden de su mesa principal. */
  function handleSelectMesa(mesa) {
    const principalId = getMasterTableId(state.mesas, mesa.id)
    const orden = getActiveOrderForTable(state.ordenes, principalId)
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

        <div className="admin-header__actions">
          <button
            type="button"
            className="button button--ghost"
            onClick={() => setEditorOpen(true)}
          >
            Editar mapa
          </button>
          <Link to="/" className="button button--ghost">
            Volver a la portada
          </Link>
        </div>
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
          key={ordenSeleccionada.id}
          orden={ordenSeleccionada}
          mesa={mesasPorId[ordenSeleccionada.mesaId]}
          mozos={state.mozos}
          esclavas={esclavas}
          candidatas={candidatas}
          onClose={() => setSelectedOrderId(null)}
          onPrepare={(pedidoIds) =>
            prepareOrderItems(ordenSeleccionada.id, pedidoIds)
          }
          onDispatch={(pedidoIds) =>
            dispatchOrderItems(ordenSeleccionada.id, pedidoIds)
          }
          onCancelItem={(pedidoId) =>
            cancelOrderItem(ordenSeleccionada.id, pedidoId)
          }
          onAddItems={(items) => sendOrder(ordenSeleccionada.mesaId, items)}
          onSetSlaves={(slaveIds) =>
            setSlaveTables(ordenSeleccionada.mesaId, slaveIds)
          }
          onCharge={handleCharge}
        />
      )}

      {editorOpen && (
        <TableEditor
          mesas={state.mesas}
          onAdd={addTable}
          onUpdate={updateTable}
          onRemove={removeTable}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  )
}
