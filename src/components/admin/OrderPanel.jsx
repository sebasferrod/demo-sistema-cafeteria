/**
 * OrderPanel.jsx — panel de la orden a pantalla completa.
 *
 * Se abre al hacer click en una mesa del mapa o en una tarjeta de la cola.
 * Muestra, agrupados por estado, los pedidos despachados, en preparación y
 * pendientes, con su precio individual y el total acumulado. Desde acá el
 * mostrador puede:
 *   - mandar a preparar (individual o todo el grupo de pendientes);
 *   - marcar como despachado (individual o todo lo no despachado);
 *   - cobrar la orden: elegir el mozo que atendió, cargar la propina y
 *     liberar la mesa.
 *
 * Las acciones se reciben por props; el componente no toca el store.
 */
import { useState } from 'react'
import { formatPrice } from '../../lib/format.js'
import {
  PEDIDO_DESPACHADO,
  PEDIDO_EN_PREPARACION,
  PEDIDO_PENDIENTE,
  getDispatchedTotal,
  getOrderState,
  getOrderTotal,
} from '../../orders.js'

/** Grupos en que se muestran los pedidos. */
const GRUPOS = [
  { estado: PEDIDO_PENDIENTE, titulo: 'Pendientes' },
  { estado: PEDIDO_EN_PREPARACION, titulo: 'En preparación' },
  { estado: PEDIDO_DESPACHADO, titulo: 'Despachados' },
]

/** Texto legible del estado derivado de la orden. */
const ESTADO_LABELS = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  despachada: 'Despachada',
  cuenta_solicitada: 'Cuenta solicitada',
  cerrada: 'Cerrada',
}

export default function OrderPanel({
  orden,
  mesa,
  mozos,
  onClose,
  onPrepare,
  onDispatch,
  onCharge,
}) {
  // Estado local del formulario de cobro.
  const [mozoId, setMozoId] = useState(mozos[0]?.id ?? '')
  const [propina, setPropina] = useState('')
  const [error, setError] = useState('')

  const estado = getOrderState(orden)
  // Total que se cobra (toda la cuenta) y total acumulado de lo ya entregado
  // (los pendientes y en preparación se ven solo con su monto individual).
  const total = getOrderTotal(orden)
  const totalDespachado = getDispatchedTotal(orden)

  const pendientes = orden.pedidos.filter((pedido) => pedido.estado === PEDIDO_PENDIENTE)
  const noDespachados = orden.pedidos.filter((pedido) => pedido.estado !== PEDIDO_DESPACHADO)

  /** Valida la propina y dispara el cobro. */
  function handleCharge() {
    const propinaNumero = propina === '' ? 0 : Number(propina)

    if (!Number.isInteger(propinaNumero) || propinaNumero < 0) {
      setError('La propina debe ser un número entero mayor o igual a cero.')
      return
    }

    setError('')
    onCharge({ mozoId, propina: propinaNumero })
  }

  return (
    <div className="order-panel-backdrop" role="presentation">
      <div
        className="order-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="orden-titulo"
      >
        <header className="order-panel__header">
          <div>
            <p className="eyebrow">Mostrador</p>
            <h2 id="orden-titulo" className="order-panel__title">
              Mesa {mesa?.numero ?? '?'} · Orden N° {orden.numero}
            </h2>
          </div>

          <div className="order-panel__actions">
            <span className={`estado-badge estado-badge--${estado}`}>
              {ESTADO_LABELS[estado] ?? estado}
            </span>
            <button type="button" className="button button--ghost" onClick={onClose}>
              Volver al mapa
            </button>
          </div>
        </header>

        {orden.cuentaSolicitada && !orden.cerradaEn && (
          <p className="order-panel__note">
            El cliente pidió la cuenta: la mesa está lista para cobrar.
          </p>
        )}

        {/* Acciones sobre todo el grupo */}
        <div className="order-panel__group-actions">
          <button
            type="button"
            className="button button--primary button--sm"
            onClick={() => onPrepare(pendientes.map((pedido) => pedido.id))}
            disabled={pendientes.length === 0}
          >
            Mandar a preparar todo
          </button>
          <button
            type="button"
            className="button button--ghost button--sm"
            onClick={() => onDispatch(noDespachados.map((pedido) => pedido.id))}
            disabled={noDespachados.length === 0}
          >
            Marcar despachado todo
          </button>
        </div>

        {GRUPOS.map((grupo) => {
          const pedidos = orden.pedidos.filter((pedido) => pedido.estado === grupo.estado)
          if (pedidos.length === 0) return null

          return (
            <div key={grupo.estado} className="order-group">
              <h3>{grupo.titulo}</h3>

              <ul className="order-list">
                {pedidos.map((pedido) => (
                  <li key={pedido.id} className="order-item">
                    <div className="order-item__info">
                      <span className="order-item__name">
                        {pedido.cantidad} × {pedido.nombre}
                      </span>
                      <span className="order-item__unit">
                        {formatPrice(pedido.precioUnitario)} c/u
                      </span>
                    </div>

                    <div className="order-item__actions">
                      {pedido.estado === PEDIDO_PENDIENTE && (
                        <>
                          <button
                            type="button"
                            className="button button--ghost button--xs"
                            onClick={() => onPrepare([pedido.id])}
                          >
                            Mandar a preparar
                          </button>
                          <button
                            type="button"
                            className="button button--ghost button--xs"
                            onClick={() => onDispatch([pedido.id])}
                          >
                            Despachar
                          </button>
                        </>
                      )}

                      {pedido.estado === PEDIDO_EN_PREPARACION && (
                        <button
                          type="button"
                          className="button button--ghost button--xs"
                          onClick={() => onDispatch([pedido.id])}
                        >
                          Marcar despachado
                        </button>
                      )}
                    </div>

                    <span className="order-item__subtotal">
                      {formatPrice(pedido.precioUnitario * pedido.cantidad)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}

        <div className="order-panel__total">
          <span>Total acumulado de despachados</span>
          <strong>{formatPrice(totalDespachado)}</strong>
        </div>

        {/* Formulario de cobro: mozo + propina */}
        <section className="charge" aria-label="Cobro de la orden">
          <h3>Cobrar y liberar mesa</h3>

          <div className="charge__fields">
            <label className="field">
              <span>Mozo que atendió</span>
              <select value={mozoId} onChange={(event) => setMozoId(event.target.value)}>
                {mozos.map((mozo) => (
                  <option key={mozo.id} value={mozo.id}>
                    {mozo.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Propina (opcional)</span>
              <input
                type="number"
                min="0"
                step="100"
                value={propina}
                placeholder="0"
                onChange={(event) => setPropina(event.target.value)}
              />
            </label>
          </div>

          <div className="charge__total">
            <span>Total de la cuenta</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          {error && (
            <p className="charge__error" role="alert">
              {error}
            </p>
          )}

          <button
            type="button"
            className="button button--primary"
            onClick={handleCharge}
            disabled={!mozoId}
          >
            Cobrar y liberar mesa
          </button>
        </section>
      </div>
    </div>
  )
}
