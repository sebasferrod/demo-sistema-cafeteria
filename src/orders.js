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
// Un pedido cancelado queda en la orden como historial, pero no se atiende
// ni se cobra: los totales y el estado de la orden lo ignoran.
export const PEDIDO_CANCELADO = 'cancelado'

/** Estados posibles de una orden completa. */
export const ORDEN_PENDIENTE = 'pendiente'
export const ORDEN_EN_PREPARACION = 'en_preparacion'
export const ORDEN_DESPACHADA = 'despachada'
export const ORDEN_CUENTA_SOLICITADA = 'cuenta_solicitada'
export const ORDEN_CERRADA = 'cerrada'
// La orden se canceló antes de que empezara la preparación: no se cobra.
export const ORDEN_CANCELADA = 'cancelada'

/**
 * Estados posibles de una mesa en el mapa del administrador.
 * Se derivan de la orden abierta de la mesa (nunca se guardan).
 *   - libre              → verde
 *   - pendiente          → rojo (pedido sin atender)
 *   - en_preparacion     → magenta
 *   - despachada         → cian
 *   - cuenta_solicitada  → ámbar (el anteproyecto lo llama "lista para cobro")
 */
export const MESA_LIBRE = 'libre'
export const MESA_PENDIENTE = 'pendiente'
export const MESA_EN_PREPARACION = 'en_preparacion'
export const MESA_DESPACHADA = 'despachada'
export const MESA_CUENTA_SOLICITADA = 'cuenta_solicitada'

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

/**
 * Total de la orden: suma precio unitario × cantidad de cada pedido,
 * sin contar los pedidos cancelados.
 */
export function getOrderTotal(orden) {
  return orden.pedidos
    .filter((pedido) => pedido.estado !== PEDIDO_CANCELADO)
    .reduce(
      (total, pedido) => total + pedido.precioUnitario * pedido.cantidad,
      0,
    )
}

/**
 * Total acumulado de los pedidos YA despachados (entregados en la mesa).
 * Es el monto que muestra el panel del administrador como "total acumulado";
 * los pedidos pendientes y en preparación se muestran solo con su monto
 * individual (regla del anteproyecto).
 */
export function getDispatchedTotal(orden) {
  return orden.pedidos
    .filter((pedido) => pedido.estado === PEDIDO_DESPACHADO)
    .reduce(
      (total, pedido) => total + pedido.precioUnitario * pedido.cantidad,
      0,
    )
}

/**
 * Estado de la orden derivado de sus pedidos y sus banderas.
 * El orden de las comprobaciones es la prioridad (ver comentario del archivo).
 */
export function getOrderState(orden) {
  if (orden.canceladaEn) return ORDEN_CANCELADA
  if (orden.cerradaEn) return ORDEN_CERRADA
  if (orden.cuentaSolicitada) return ORDEN_CUENTA_SOLICITADA

  // Caso borde: orden sin pedidos (no debería pasar en la maqueta).
  if (orden.pedidos.length === 0) return ORDEN_PENDIENTE

  // Los pedidos cancelados no se atienden: se sacan del análisis.
  const activos = orden.pedidos.filter(
    (pedido) => pedido.estado !== PEDIDO_CANCELADO,
  )

  if (activos.some((pedido) => pedido.estado === PEDIDO_PENDIENTE)) {
    return ORDEN_PENDIENTE
  }
  if (activos.some((pedido) => pedido.estado === PEDIDO_EN_PREPARACION)) {
    return ORDEN_EN_PREPARACION
  }
  // Si no quedan activos (todos cancelados) `every` da true: no hay nada
  // por atender y la orden está lista para cobrar.
  if (activos.every((pedido) => pedido.estado === PEDIDO_DESPACHADO)) {
    return ORDEN_DESPACHADA
  }

  return ORDEN_PENDIENTE
}

/**
 * Un pedido se puede cancelar mientras no se haya despachado (entregado).
 * Es la regla de "el cliente no quiere el pedido" del anteproyecto.
 */
export function isPedidoCancelable(pedido) {
  return (
    pedido.estado === PEDIDO_PENDIENTE ||
    pedido.estado === PEDIDO_EN_PREPARACION
  )
}

/**
 * ¿Ya hay consumo iniciado en la orden?
 * Es true si al menos un pedido está en preparación o despachado. Mientras
 * sea false (todo pendiente o cancelado) no se puede pedir la cuenta ni
 * pagar: lo único que tiene sentido es cancelar el pedido, sin cobro.
 */
export function hasStartedItems(orden) {
  return orden.pedidos.some(
    (pedido) =>
      pedido.estado === PEDIDO_EN_PREPARACION ||
      pedido.estado === PEDIDO_DESPACHADO,
  )
}

/**
 * La orden completa se puede cancelar antes de que empiece la preparación:
 * tiene que haber al menos un pedido pendiente y ninguno en preparación o
 * despachado; la orden no puede estar cerrada ni con la cuenta pedida.
 */
export function isOrderCancelable(orden) {
  if (orden.cerradaEn || orden.cuentaSolicitada) return false
  if (!orden.pedidos.some((pedido) => pedido.estado === PEDIDO_PENDIENTE)) return false
  return !hasStartedItems(orden)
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

/**
 * Devuelve el id de la mesa principal de una mesa.
 * Si la mesa es esclava de otra, devuelve la principal (su `esclavaDe`);
 * si no, devuelve la misma mesa. Así el resto del código siempre trabaja
 * con la mesa que tiene la orden.
 */
export function getMasterTableId(mesas, mesaId) {
  const mesa = mesas.find((item) => item.id === mesaId)
  return mesa?.esclavaDe ?? mesaId
}

/**
 * Lista las mesas esclavas de una mesa principal (las que la acompañan).
 */
export function getSlaveTables(mesas, masterMesaId) {
  return mesas.filter((mesa) => mesa.esclavaDe === masterMesaId)
}

/**
 * Estado de una mesa para pintarla en el mapa del administrador.
 *
 * Si la mesa es esclava de otra, su estado es el de la mesa principal
 * (está ocupada aunque no tenga pedidos propios). Si la mesa (o su
 * principal) no tiene orden abierta, está libre.
 *
 * `mesas` es opcional: sin él solo se resuelven mesas sin unión.
 */
export function getTableState(ordenes, mesaId, mesas = []) {
  const principalId = getMasterTableId(mesas, mesaId)
  const orden = getActiveOrderForTable(ordenes, principalId)
  if (!orden) return MESA_LIBRE

  const estadoOrden = getOrderState(orden)
  if (estadoOrden === ORDEN_CUENTA_SOLICITADA) return MESA_CUENTA_SOLICITADA
  if (estadoOrden === ORDEN_PENDIENTE) return MESA_PENDIENTE
  if (estadoOrden === ORDEN_EN_PREPARACION) return MESA_EN_PREPARACION
  if (estadoOrden === ORDEN_DESPACHADA) return MESA_DESPACHADA

  // Una orden cerrada no es "activa", así que en la práctica no llega acá.
  return MESA_LIBRE
}

/**
 * Cola de pedidos pendientes para el costado del mapa.
 *
 * Recorre las órdenes abiertas (las cerradas ya no existen para la cocina),
 * junta sus pedidos en estado pendiente y los ordena por antigüedad: el que
 * espera hace más tiempo va arriba. Devuelve `[{ orden, pedido }]` para que
 * la tarjeta pueda mostrar mesa, número de orden, hora y tiempo de espera.
 */
export function getPendingQueue(ordenes) {
  const pendientes = []

  ordenes.forEach((orden) => {
    if (orden.cerradaEn) return
    orden.pedidos.forEach((pedido) => {
      if (pedido.estado === PEDIDO_PENDIENTE) {
        pendientes.push({ orden, pedido })
      }
    })
  })

  return pendientes.sort(
    (a, b) =>
      a.pedido.agregadoEn - b.pedido.agregadoEn ||
      a.pedido.id.localeCompare(b.pedido.id),
  )
}
