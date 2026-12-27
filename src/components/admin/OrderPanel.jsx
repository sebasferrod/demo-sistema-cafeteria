/**
 * OrderPanel.jsx — panel de la orden a pantalla completa.
 *
 * Se abre al hacer click en una mesa del mapa (o en una mesa esclava, que
 * abre la orden de su principal) o en una tarjeta de la cola. Muestra,
 * agrupados por estado, los pedidos despachados, en preparación, pendientes
 * y cancelados, con su precio individual y el total acumulado de los
 * despachados. Desde acá el mostrador puede:
 *   - mandar a preparar (individual o todo el grupo de pendientes);
 *   - marcar como despachado (individual o todo lo no despachado);
 *   - cancelar un pedido que todavía no se despachó;
 *   - agregar pedidos a la orden (modo clásico de cafetería);
 *   - unir o desunir mesas esclavas;
 *   - cobrar: mozo, propina, descuento opcional y total a cobrar.
 *
 * Las acciones se reciben por props; el componente no toca el store.
 */
import { useState } from 'react'
import { formatPrice } from '../../lib/format.js'
import {
  PEDIDO_CANCELADO,
  PEDIDO_DESPACHADO,
  PEDIDO_EN_PREPARACION,
  PEDIDO_PENDIENTE,
  getDispatchedTotal,
  getOrderState,
  getOrderTotal,
  isPedidoCancelable,
} from '../../orders.js'
import AddItemsForm from './AddItemsForm.jsx'

/** Grupos en que se muestran los pedidos. */
const GRUPOS = [
  { estado: PEDIDO_PENDIENTE, titulo: 'Pendientes' },
  { estado: PEDIDO_EN_PREPARACION, titulo: 'En preparación' },
  { estado: PEDIDO_DESPACHADO, titulo: 'Despachados' },
  { estado: PEDIDO_CANCELADO, titulo: 'Cancelados' },
]

/** Texto legible del estado derivado de la orden. */
const ESTADO_LABELS = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  despachada: 'Despachada',
  cuenta_solicitada: 'Cuenta solicitada',
  cerrada: 'Cerrada',
  cancelada: 'Cancelada',
}

export default function OrderPanel({
  orden,
  mesa,
  mozos,
  esclavas,
  candidatas,
  onClose,
  onPrepare,
  onDispatch,
  onCancelItem,
  onAddItems,
  onSetSlaves,
  onCharge,
}) {
  // Estado local de los formularios del panel.
  const [mozoId, setMozoId] = useState(mozos[0]?.id ?? '')
  const [propina, setPropina] = useState('')
  const [descuento, setDescuento] = useState('')
  const [mesaElegida, setMesaElegida] = useState('')
  const [error, setError] = useState('')

  const estado = getOrderState(orden)

  // Total que se cobra (toda la cuenta salvo cancelados) y total acumulado
  // de lo ya entregado (los pendientes y en preparación se ven solo con su
  // monto individual).
  const total = getOrderTotal(orden)
  const totalDespachado = getDispatchedTotal(orden)

  const pendientes = orden.pedidos.filter((pedido) => pedido.estado === PEDIDO_PENDIENTE)
  const noDespachados = orden.pedidos.filter(
    (pedido) =>
      pedido.estado === PEDIDO_PENDIENTE || pedido.estado === PEDIDO_EN_PREPARACION,
  )

  // Descuento: monto en pesos, entero, entre 0 y el total de la cuenta.
  const descuentoNumero = descuento === '' ? 0 : Number(descuento)
  const descuentoValido =
    Number.isInteger(descuentoNumero) && descuentoNumero >= 0 && descuentoNumero <= total
  const totalACobrar = descuentoValido ? total - descuentoNumero : total

  /** Valida propina y descuento, y dispara el cobro. */
  function handleCharge() {
    const propinaNumero = propina === '' ? 0 : Number(propina)

    if (!Number.isInteger(propinaNumero) || propinaNumero < 0) {
      setError('La propina debe ser un número entero mayor o igual a cero.')
      return
    }
    if (!descuentoValido) {
      setError(
        'El descuento debe ser un número entero mayor o igual a cero y no puede superar el total de la cuenta.',
      )
      return
    }

    setError('')
    onCharge({ mozoId, propina: propinaNumero, descuento: descuentoNumero })
  }

  /** Une la mesa elegida en el select a las esclavas actuales. */
  function handleAddSlave() {
    if (!mesaElegida) return
    const idsActuales = esclavas.map((item) => item.id)
    onSetSlaves([...idsActuales, mesaElegida])
    setMesaElegida('')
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
                  <li
                    key={pedido.id}
                    className={
                      pedido.estado === PEDIDO_CANCELADO
                        ? 'order-item order-item--cancelled'
                        : 'order-item'
                    }
                  >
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

                      {isPedidoCancelable(pedido) && (
                        <button
                          type="button"
                          className="button button--ghost button--xs"
                          onClick={() => onCancelItem(pedido.id)}
                        >
                          Cancelar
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

        {/* Agregar pedidos a la orden (modo clásico de cafetería) */}
        <AddItemsForm onAdd={onAddItems} disabled={orden.cuentaSolicitada} />

        {/* Mesas unidas (esclavas) */}
        <section className="slaves" aria-label="Mesas unidas">
          <h3>Mesas unidas</h3>

          {esclavas.length === 0 ? (
            <p className="slaves__empty">Ninguna mesa esclava.</p>
          ) : (
            <ul className="slaves__list">
              {esclavas.map((esclava) => (
                <li key={esclava.id} className="slaves__item">
                  <span>Mesa {esclava.numero}</span>
                  <button
                    type="button"
                    className="button button--ghost button--xs"
                    onClick={() =>
                      onSetSlaves(
                        esclavas
                          .filter((item) => item.id !== esclava.id)
                          .map((item) => item.id),
                      )
                    }
                  >
                    Desunir
                  </button>
                </li>
              ))}
            </ul>
          )}

          {candidatas.length > 0 && (
            <div className="slaves__add">
              <label className="field">
                <span>Unir con la mesa</span>
                <select
                  value={mesaElegida}
                  onChange={(event) => setMesaElegida(event.target.value)}
                >
                  <option value="">Elegí una mesa…</option>
                  {candidatas.map((candidata) => (
                    <option key={candidata.id} value={candidata.id}>
                      Mesa {candidata.numero}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="button button--ghost button--sm"
                onClick={handleAddSlave}
                disabled={!mesaElegida}
              >
                Unir mesa
              </button>
            </div>
          )}
        </section>

        {/* Formulario de cobro: mozo + propina + descuento */}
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

            <label className="field">
              <span>Descuento (opcional)</span>
              <input
                type="number"
                min="0"
                step="100"
                value={descuento}
                placeholder="0"
                onChange={(event) => setDescuento(event.target.value)}
              />
            </label>
          </div>

          <div className="charge__total">
            <span>Total de la cuenta</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          {descuentoValido && descuentoNumero > 0 && (
            <div className="charge__total">
              <span>Descuento</span>
              <strong>− {formatPrice(descuentoNumero)}</strong>
            </div>
          )}

          <div className="charge__total charge__total--final">
            <span>Total a cobrar</span>
            <strong>{formatPrice(totalACobrar)}</strong>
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
