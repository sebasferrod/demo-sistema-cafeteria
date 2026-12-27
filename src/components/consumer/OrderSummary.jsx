/**
 * OrderSummary.jsx — la cuenta actual de la mesa.
 *
 * Muestra los pedidos agrupados por estado y, en el grupo de pendientes,
 * los controles para editar cantidad o quitar el pedido (la regla de
 * editabilidad la decide `isPedidoEditable` en src/orders.js).
 *
 * Acciones del cliente:
 *   - Mientras nada empezó a prepararse (todos los pedidos pendientes) solo
 *     se ofrece "Cancelar pedido": se cancela sin cobrar porque no se consumió
 *     nada (`isOrderCancelable`).
 *   - Cuando hay al menos un pedido en preparación o despachado
 *     (`hasStartedItems`) aparecen "Pedir la cuenta" y el pago simulado con
 *     Mercado Pago.
 */
import { formatPrice } from '../../lib/format.js'
import {
  PEDIDO_DESPACHADO,
  PEDIDO_EN_PREPARACION,
  PEDIDO_PENDIENTE,
  getOrderState,
  getOrderTotal,
  hasStartedItems,
  isOrderCancelable,
  isPedidoEditable,
} from '../../orders.js'

/** Grupos en los que se muestran los pedidos y cómo se titulan. */
const GRUPOS = [
  {
    estado: PEDIDO_PENDIENTE,
    titulo: 'Pendientes',
    nota: 'Se pueden modificar hasta que empiecen a prepararse.',
  },
  {
    estado: PEDIDO_EN_PREPARACION,
    titulo: 'En preparación',
    nota: 'Ya no se pueden modificar.',
  },
  {
    estado: PEDIDO_DESPACHADO,
    titulo: 'Despachados',
    nota: 'Ya se entregaron en la mesa.',
  },
]

/** Texto legible para el estado derivado de la orden. */
const ESTADO_LABELS = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  despachada: 'Despachada',
  cuenta_solicitada: 'Cuenta solicitada',
  cerrada: 'Cerrada',
  cancelada: 'Cancelada',
}

export default function OrderSummary({
  orden,
  onRequestBill,
  onPay,
  onCancelOrder,
  onRemoveItem,
  onChangeQuantity,
}) {
  const estado = getOrderState(orden)
  const total = getOrderTotal(orden)
  // ¿Ya se consumió algo? Si no, no se puede pedir la cuenta ni pagar.
  const consumoIniciado = hasStartedItems(orden)
  const puedeCancelar = isOrderCancelable(orden)

  return (
    <section className="order-card" aria-label="Cuenta de la mesa">
      <header className="order-card__header">
        <h2 className="order-card__title">Cuenta N° {orden.numero}</h2>
        <span className={`estado-badge estado-badge--${estado}`}>
          {ESTADO_LABELS[estado] ?? estado}
        </span>
      </header>

      {GRUPOS.map((grupo) => {
        const pedidos = orden.pedidos.filter((pedido) => pedido.estado === grupo.estado)
        if (pedidos.length === 0) return null

        return (
          <div key={grupo.estado} className="order-group">
            <h3>{grupo.titulo}</h3>
            <p className="order-group__nota">{grupo.nota}</p>

            <ul className="order-list">
              {pedidos.map((pedido) => {
                const editable = isPedidoEditable(orden, pedido)

                return (
                  <li key={pedido.id} className="order-item">
                    <div className="order-item__info">
                      <span className="order-item__name">
                        {pedido.cantidad} × {pedido.nombre}
                      </span>
                      <span className="order-item__unit">
                        {formatPrice(pedido.precioUnitario)} c/u
                      </span>
                    </div>

                    {editable && (
                      <div className="quantity quantity--sm">
                        <button
                          type="button"
                          onClick={() => onChangeQuantity(pedido.id, pedido.cantidad - 1)}
                          disabled={pedido.cantidad <= 1}
                          aria-label={`Quitar uno de ${pedido.nombre}`}
                        >
                          −
                        </button>
                        <span>{pedido.cantidad}</span>
                        <button
                          type="button"
                          onClick={() => onChangeQuantity(pedido.id, pedido.cantidad + 1)}
                          aria-label={`Agregar uno de ${pedido.nombre}`}
                        >
                          +
                        </button>
                      </div>
                    )}

                    <span className="order-item__subtotal">
                      {formatPrice(pedido.precioUnitario * pedido.cantidad)}
                    </span>

                    {editable && (
                      <button
                        type="button"
                        className="order-item__remove"
                        onClick={() => onRemoveItem(pedido.id)}
                      >
                        Quitar
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}

      <div className="order-card__total">
        <span>Total acumulado</span>
        <strong>{formatPrice(total)}</strong>
      </div>

      {consumoIniciado ? (
        <>
          {orden.cuentaSolicitada ? (
            <div className="banner banner--info" role="status">
              Pediste la cuenta. El mozo se acerca a cobrar o podés pagar desde el celular.
            </div>
          ) : (
            <div className="order-card__actions">
              <button type="button" className="button button--ghost" onClick={onRequestBill}>
                Pedir la cuenta
              </button>
            </div>
          )}

          <div className="order-card__actions">
            <button type="button" className="button button--primary" onClick={onPay}>
              Pagar con Mercado Pago (simulado)
            </button>
          </div>
        </>
      ) : (
        puedeCancelar && (
          <div className="order-card__actions">
            <button type="button" className="button button--ghost" onClick={onCancelOrder}>
              Cancelar pedido
            </button>
          </div>
        )
      )}
    </section>
  )
}
