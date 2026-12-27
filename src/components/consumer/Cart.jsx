/**
 * Cart.jsx — la cola de pedido antes de enviar.
 *
 * Muestra lo que el cliente fue eligiendo y todavía no mandó a la cocina.
 * El botón "Enviar pedido" dispara `onSend`, que en ConsumerApp llama a
 * `sendOrder` del store. Si la cuenta ya fue pedida, todo queda deshabilitado.
 *
 * Recibe `ref` para que ConsumerApp pueda scrollear hasta esta sección desde
 * el botón flotante que se muestra en celular.
 */
import { formatPrice } from '../../lib/format.js'

// En React 19 `ref` viaja como una prop normal: ConsumerApp la ata a este
// <aside> para que el botón flotante de celular pueda hacer scroll hasta acá.
export default function Cart({ ref, items, total, onAdd, onRemove, onSend, disabled }) {
  const vacio = items.length === 0

  return (
    <aside ref={ref} className="cart" aria-label="Tu pedido">
      <h2>Tu pedido</h2>

      {vacio ? (
        <p className="cart__empty">Todavía no elegiste productos.</p>
      ) : (
        <ul className="cart__list">
          {items.map(({ producto, cantidad }) => (
            <li key={producto.id} className="cart__item">
              <div className="cart__item-info">
                <span>{producto.nombre}</span>
                <span className="cart__item-price">
                  {formatPrice(producto.precio * cantidad)}
                </span>
              </div>

              <div className="quantity quantity--sm">
                <button
                  type="button"
                  onClick={() => onRemove(producto.id)}
                  disabled={disabled}
                  aria-label={`Quitar uno de ${producto.nombre}`}
                >
                  −
                </button>
                <span>{cantidad}</span>
                <button
                  type="button"
                  onClick={() => onAdd(producto.id)}
                  disabled={disabled}
                  aria-label={`Agregar uno de ${producto.nombre}`}
                >
                  +
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="cart__total">
        <span>Total</span>
        <strong>{formatPrice(total)}</strong>
      </div>

      <button
        type="button"
        className="button button--primary button--block"
        onClick={onSend}
        disabled={vacio || disabled}
      >
        Enviar pedido
      </button>

      <p className="cart__hint">
        Al enviar, los productos quedan encolados en la cocina. Después solo se pueden
        modificar los que siguen pendientes.
      </p>
    </aside>
  )
}
