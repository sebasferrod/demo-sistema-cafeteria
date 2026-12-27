/**
 * orders.js — reglas de negocio de las órdenes (lógica pura).
 *
 * ¿Por qué un archivo separado del store?
 *   Estas funciones NO tocan localStorage ni React: reciben datos y devuelven
 *   datos nuevos. Eso las hace fáciles de testear y de razonar. El store
 *   (src/store.js) las usa dentro de sus acciones y se encarga de persistir.
 *
 * Vocabulario del anteproyecto:
 *   - Orden: la cuenta de una mesa (una por mesa mientras está abierta).
 *   - Pedido: cada línea dentro de la orden (un producto con su cantidad).
 *     El anteproyecto también llama "pedido" al conjunto que el cliente envía;
 *     acá el grupo enviado se descompone en pedidos individuales para poder
 *     mandarlos a preparar o despachar de a uno, como pide el administrador.
 *
 * Estados de un pedido:
 *   pendiente → en_preparacion → despachado
 *   (los productos con requierePreparacion: false pueden pasar de pendiente
 *    a despachado sin pasar por preparación).
 *
 * Estados de la orden (se DERIVAN de sus pedidos, no se guardan):
 *   cerrada > cuenta_solicitada > pendiente > en_preparacion > despachada
 */
import productosData from '../data/productos.json'

/** Estados posibles de un pedido individual. */
export const PEDIDO_PENDIENTE = 'pendiente'
export const PEDIDO_EN_PREPARACION = 'en_preparacion'
export const PEDIDO_DESPACHADO = 'despachado'

/** Estados posibles de una orden completa. */
export const ORDEN_PENDIENTE = 'pendiente'
export const ORDEN_EN_PREPARACION = 'en_preparacion'
export const ORDEN_DESPACHADA = 'despachada'
export const ORDEN_CUENTA_SOLICITADA = 'cuenta_solicitada'
export const ORDEN_CERRADA = 'cerrada'

/** Categorías del catálogo, en el orden en que se quieren mostrar. */
export function getCategorias() {
  return productosData.categorias
}

/** Todos los productos del catálogo hardcodeado. */
export function getProductos() {
  return productosData.productos
}

/** Busca un producto por id. Devuelve undefined si no existe. */
export function getProducto(productoId) {
  return productosData.productos.find((producto) => producto.id === productoId)
}

/**
 * Convierte los ítems del carrito en pedidos listos para guardar en una orden.
 *
 * `cartItems` es `[{ productoId, cantidad }]`. Los datos del producto
 * (nombre, precio, requierePreparacion) se copian del catálogo en ese momento:
 * si mañana cambia el precio, lo ya pedido conserva el precio pactado.
 *
 * `secuenciaInicial` es la cantidad de pedidos que la orden ya creó; se usa
 * para que los ids nuevos no choquen con los anteriores aunque se hayan
 * borrado pedidos. Devuelve `{ pedidos, secuenciaPedidos }`.
 */
export function buildPedidos({ ordenId, cartItems, ahora, secuenciaInicial = 0 }) {
  let secuencia = secuenciaInicial

  const pedidos = cartItems.map(({ productoId, cantidad }) => {
    const producto = getProducto(productoId)
    if (!producto) {
      throw new Error(`Producto desconocido: ${productoId}`)
    }
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      throw new Error(`Cantidad inválida para ${productoId}`)
    }

    secuencia += 1
    return {
      // Id único y legible: orden-3-p1, orden-3-p2, ...
      id: `${ordenId}-p${secuencia}`,
      productoId: producto.id,
      nombre: producto.nombre,
      precioUnitario: producto.precio,
      cantidad,
      requierePreparacion: producto.requierePreparacion,
      estado: PEDIDO_PENDIENTE,
      agregadoEn: ahora,
    }
  })

  return { pedidos, secuenciaPedidos: secuencia }
}

/** Total de la orden: suma precio unitario × cantidad de cada pedido. */
export function getOrderTotal(orden) {
  return orden.pedidos.reduce(
    (total, pedido) => total + pedido.precioUnitario * pedido.cantidad,
    0,
  )
}

/**
 * Estado de la orden derivado de sus pedidos y sus banderas.
 * El orden de las comprobaciones es la prioridad (ver comentario del archivo).
 */
export function getOrderState(orden) {
  if (orden.cerradaEn) return ORDEN_CERRADA
  if (orden.cuentaSolicitada) return ORDEN_CUENTA_SOLICITADA

  if (orden.pedidos.some((pedido) => pedido.estado === PEDIDO_PENDIENTE)) {
    return ORDEN_PENDIENTE
  }
  if (orden.pedidos.some((pedido) => pedido.estado === PEDIDO_EN_PREPARACION)) {
    return ORDEN_EN_PREPARACION
  }
  if (
    orden.pedidos.length > 0 &&
    orden.pedidos.every((pedido) => pedido.estado === PEDIDO_DESPACHADO)
  ) {
    return ORDEN_DESPACHADA
  }

  // Caso borde: orden sin pedidos (no debería pasar en la maqueta).
  return ORDEN_PENDIENTE
}

/** Una orden se puede modificar solo si está abierta y todavía no se pidió la cuenta. */
export function isOrderEditable(orden) {
  return !orden.cerradaEn && !orden.cuentaSolicitada
}

/**
 * Un pedido es editable solo si su orden es editable y el pedido todavía
 * no empezó a prepararse. Cuando el administrador lo pasa a "en preparación"
 * queda bloqueado (regla del anteproyecto).
 */
export function isPedidoEditable(orden, pedido) {
  return isOrderEditable(orden) && pedido.estado === PEDIDO_PENDIENTE
}

/**
 * Devuelve la orden abierta (cuenta actual) de una mesa, o null si la mesa
 * no tiene ninguna orden sin cerrar.
 */
export function getActiveOrderForTable(ordenes, mesaId) {
  return (
    ordenes.find((orden) => orden.mesaId === mesaId && !orden.cerradaEn) ?? null
  )
}
