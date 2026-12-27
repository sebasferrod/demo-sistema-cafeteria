/**
 * PaymentSimulation.jsx — modal de pago simulado con Mercado Pago.
 *
 * En el proyecto real este paso redirige a la pasarela de Mercado Pago y,
 * cuando el pago se acredita, la orden se cierra sola. En la maqueta no hay
 * backend ni credenciales: se muestra el mismo circuito con una confirmación
 * simulada que cierra la orden.
 */
import { formatPrice } from '../../lib/format.js'
import { PEDIDO_CANCELADO, getOrderTotal } from '../../orders.js'

export default function PaymentSimulation({ orden, onConfirm, onCancel }) {
  const total = getOrderTotal(orden)

  return (
    // El fondo oscuro cierra el modal al hacer click fuera de la caja.
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pago-titulo"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Mercado Pago · simulado</p>
        <h2 id="pago-titulo">Pagar {formatPrice(total)}</h2>

        <p className="modal__text">
          En el proyecto real, este paso abre la pasarela de Mercado Pago en el celular
          del cliente. En la maqueta simulamos la confirmación: al pagar, la orden se
          cierra y la mesa queda libre.
        </p>

        <ul className="modal__items">
          {/* Los pedidos cancelados no se cobran: no se listan. */}
          {orden.pedidos
            .filter((pedido) => pedido.estado !== PEDIDO_CANCELADO)
            .map((pedido) => (
            <li key={pedido.id}>
              <span>
                {pedido.cantidad} × {pedido.nombre}
              </span>
              <span>{formatPrice(pedido.precioUnitario * pedido.cantidad)}</span>
            </li>
          ))}
          <li className="modal__items-total">
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </li>
        </ul>

        <div className="modal__actions">
          <button type="button" className="button button--primary" onClick={onConfirm}>
            Confirmar pago simulado
          </button>
          <button type="button" className="button button--ghost" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
