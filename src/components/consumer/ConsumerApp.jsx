/**
 * ConsumerApp.jsx — la aplicación del cliente para una mesa concreta.
 *
 * Es el componente que "orquesta" la maqueta del consumidor. Su estado local
 * (useState) es solo el carrito que el cliente todavía no envió y si el modal
 * de pago está abierto. Todo lo que ya se envió vive en el store (localStorage).
 *
 * Piezas que dibuja:
 *   - Cabecera con la mesa y el estado de la cuenta.
 *   - <OrderSummary />       la cuenta actual de la mesa (si existe).
 *   - <Catalog />            el menú.
 *   - <Cart />               el carrito y el botón "Enviar pedido".
 *   - <PaymentSimulation />  modal de pago simulado.
 */
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../../lib/format.js'
import {
  getActiveOrderForTable,
  getCategorias,
  getMasterTableId,
  getOrderTotal,
  getProductos,
} from '../../orders.js'
import {
  cancelOrder,
  payOrder,
  removeOrderItem,
  requestBill,
  sendOrder,
  updateOrderItemQuantity,
  useStore,
} from '../../store.js'
import Cart from './Cart.jsx'
import Catalog from './Catalog.jsx'
import OrderSummary from './OrderSummary.jsx'
import PaymentSimulation from './PaymentSimulation.jsx'

export default function ConsumerApp({ mesa, onChangeTable }) {
  // Estado persistido (se re-renderiza cuando cambia en cualquier pestaña).
  const state = useStore()

  // Estado local del componente: solo dura mientras la página está abierta.
  // `cart` es un objeto { [productoId]: cantidad }.
  const [cart, setCart] = useState({})
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [ultimaOrdenPagada, setUltimaOrdenPagada] = useState(null)
  const [ultimaOrdenCancelada, setUltimaOrdenCancelada] = useState(null)

  // Referencia a la sección del carrito: el botón flotante de celular lleva
  // hasta ahí con scroll suave (ver ".floating-cart" en styles/consumer.css).
  const cartRef = useRef(null)

  const categorias = getCategorias()
  const productos = getProductos()

  // La orden abierta de la mesa (la "cuenta actual") o null si está libre.
  // Si la mesa es esclava de otra, la cuenta es la de su mesa principal.
  const principalId = getMasterTableId(state.mesas, mesa.id)
  const orden = getActiveOrderForTable(state.ordenes, principalId)
  const cuentaPedida = Boolean(orden && orden.cuentaSolicitada)

  // Pasamos el carrito a una lista [{ producto, cantidad }] para mostrar.
  // useMemo evita recalcularla si el carrito no cambió.
  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .map(([productoId, cantidad]) => ({
          producto: productos.find((item) => item.id === productoId),
          cantidad,
        }))
        .filter((item) => item.producto && item.cantidad > 0),
    [cart, productos],
  )

  const cartTotal = cartItems.reduce(
    (total, item) => total + item.producto.precio * item.cantidad,
    0,
  )

  /** Suma una unidad de un producto al carrito local. */
  function addToCart(productoId) {
    setCart((prev) => ({ ...prev, [productoId]: (prev[productoId] ?? 0) + 1 }))
  }

  /** Resta una unidad; si llega a cero, saca el producto del carrito. */
  function removeFromCart(productoId) {
    setCart((prev) => {
      const cantidad = (prev[productoId] ?? 0) - 1
      if (cantidad <= 0) {
        const { [productoId]: _quitado, ...resto } = prev
        return resto
      }
      return { ...prev, [productoId]: cantidad }
    })
  }

  /**
   * Envía el carrito a la cocina: se convierte en pedidos pendientes.
   * Después de enviar, sube automáticamente hasta el resumen de la cuenta
   * (que está arriba del catálogo) para que el cliente vea su pedido.
   */
  function handleSend() {
    if (cartItems.length === 0) return

    const enviado = sendOrder(
      mesa.id,
      cartItems.map(({ producto, cantidad }) => ({ productoId: producto.id, cantidad })),
    )

    if (enviado) {
      setCart({})
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  /** Lleva al carrito con scroll suave (botón flotante de celular). */
  function handleScrollToCart() {
    cartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  /**
   * Cancela la orden completa antes de que empiece la preparación.
   * No se cobra nada: la orden se descarta y la mesa queda libre.
   */
  function handleCancelOrder() {
    if (!orden) return

    const confirmado = window.confirm('¿Cancelar el pedido? No se cobrará nada.')
    if (!confirmado) return

    cancelOrder(orden.id)
    setUltimaOrdenCancelada(orden.numero)
    setCart({})
  }

  /** Confirma el pago simulado: cierra la orden y libera la mesa. */
  function handlePay() {
    if (!orden) return
    const total = getOrderTotal(orden)
    payOrder(orden.id)
    setPaymentOpen(false)
    setUltimaOrdenPagada({ numero: orden.numero, total })
    setCart({})
  }

  return (
    <div className="consumer">
      <header className="consumer-header">
        <div>
          <p className="eyebrow">Consumidor</p>
          <h1>Mesa {mesa.numero}</h1>
          <p className="consumer-header__meta">
            {mesa.sillas} sillas ·{' '}
            {orden ? `cuenta N° ${orden.numero} abierta` : 'mesa libre: todavía no hay pedidos'}
          </p>
        </div>
        <button type="button" className="button button--ghost" onClick={onChangeTable}>
          Cambiar de mesa
        </button>
      </header>

      {ultimaOrdenPagada && (
        <div className="banner banner--ok" role="status">
          Pago acreditado (simulado): la orden N° {ultimaOrdenPagada.numero} quedó cerrada por{' '}
          {formatPrice(ultimaOrdenPagada.total)}. ¡Gracias!
        </div>
      )}

      {ultimaOrdenCancelada && (
        <div className="banner banner--info" role="status">
          Cancelaste el pedido de la orden N° {ultimaOrdenCancelada}. No se cobró nada.
        </div>
      )}

      {orden && (
        <OrderSummary
          orden={orden}
          onRequestBill={() => requestBill(orden.id)}
          onPay={() => setPaymentOpen(true)}
          onCancelOrder={handleCancelOrder}
          onRemoveItem={(pedidoId) => removeOrderItem(orden.id, pedidoId)}
          onChangeQuantity={(pedidoId, cantidad) =>
            updateOrderItemQuantity(orden.id, pedidoId, cantidad)
          }
        />
      )}

      <div className="consumer-layout">
        <Catalog
          categorias={categorias}
          productos={productos}
          cart={cart}
          onAdd={addToCart}
          onRemove={removeFromCart}
          disabled={cuentaPedida}
        />

        <Cart
          ref={cartRef}
          items={cartItems}
          total={cartTotal}
          onAdd={addToCart}
          onRemove={removeFromCart}
          onSend={handleSend}
          disabled={cuentaPedida}
        />
      </div>

      {/* En celular el carrito queda debajo del catálogo: este botón flotante
          lleva hasta la sección del carrito. En escritorio está oculto por CSS
          (ahí el carrito ya se ve al costado). */}
      {cartItems.length > 0 && !cuentaPedida && (
        <button type="button" className="floating-cart" onClick={handleScrollToCart}>
          <span>Enviar pedido</span>
          <span className="floating-cart__total">{formatPrice(cartTotal)}</span>
        </button>
      )}

      {paymentOpen && orden && (
        <PaymentSimulation
          orden={orden}
          onConfirm={handlePay}
          onCancel={() => setPaymentOpen(false)}
        />
      )}

      <Link to="/" className="back-link">
        ← Volver a la portada
      </Link>
    </div>
  )
}
