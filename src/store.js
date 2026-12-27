/**
 * store.js — Capa de estado compartida de la maqueta.
 *
 * ¿Por qué existe este archivo?
 *   La maqueta no tiene servidor ni base de datos (se publica en GitHub Pages),
 *   así que el "estado del local" (mesas, órdenes, mozos) vive en el
 *   `localStorage` del navegador. Este módulo es el ÚNICO lugar que lee y
 *   escribe ese estado; el resto de la app pide datos y pide cambios acá.
 *
 * Piezas:
 *   - `getState()`            → devuelve una foto del estado actual.
 *   - `setState(updater)`     → aplica un cambio, guarda y avisa a los suscriptores.
 *   - `subscribe(listener)`   → registra una función que se ejecuta en cada cambio.
 *   - `useStore(selector)`    → hook de React que conecta un componente al store.
 *   - `resetState()`          → vuelve todo a cero (borra lo guardado).
 *
 * Sincronización entre pestañas:
 *   El cliente consumidor y el cliente administrador pueden abrirse en dos
 *   pestañas del mismo navegador. Cuando una pestaña guarda, el navegador
 *   dispara el evento `storage` en las demás; este módulo lo escucha y
 *   refresca su estado en memoria para que ambas vistas se mantengan al día.
 */
import { useSyncExternalStore } from 'react'
import salon from '../data/salon.json'
import {
  PEDIDO_DESPACHADO,
  PEDIDO_EN_PREPARACION,
  PEDIDO_PENDIENTE,
  buildPedidos,
  getActiveOrderForTable,
  getOrderTotal,
  isPedidoEditable,
} from './orders.js'

/**
 * Clave con la que se guarda el estado en localStorage.
 * Incluye la versión (`:v1`) para poder cambiar el formato más adelante sin
 * pisar datos viejos de visitantes que ya abrieron la maqueta.
 */
export const STORAGE_KEY = 'sistema-cafeteria-demo:v1'

/** Versión del formato del estado. Si no coincide con lo guardado, se descarta. */
export const STATE_VERSION = 1

/**
 * Estado inicial de la maqueta: el salón definido en `data/salon.json`
 * (mesas y mozos) más las estructuras vacías que irán llenando los flujos
 * de consumidor y administrador.
 *
 * Se devuelve siempre un objeto nuevo (copias) para que nadie modifique
 * por accidente el JSON importado, que es de solo lectura.
 */
export function createInitialState() {
  return {
    version: STATE_VERSION,
    salon: { nombre: salon.nombre },
    // Copias de las mesas del salón. El estado de cada mesa (libre, ocupada,
    // con pedidos pendientes, etc.) se derivará de las órdenes más adelante.
    mesas: salon.mesas.map((mesa) => ({ ...mesa })),
    mozos: salon.mozos.map((mozo) => ({ ...mozo })),
    // Órdenes activas y cerradas. En esta entrega todavía no se crean:
    // los flujos de consumidor y administrador las van a ir llenando.
    ordenes: [],
    // Número que se le asigna a la próxima orden que se cree.
    proximoNumeroOrden: 1,
  }
}

/**
 * Devuelve el almacenamiento local del navegador, o `null` si no está
 * disponible (por ejemplo en tests, en SSR o si el navegador lo bloquea).
 * Todo el módulo tolera que devuelva `null`: la maqueta funciona en memoria.
 */
function getStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/**
 * Lee el estado guardado en localStorage y lo valida.
 * Ante cualquier problema (no hay nada guardado, el JSON está roto o la
 * versión no coincide) devuelve un estado inicial limpio.
 */
export function loadState() {
  const storage = getStorage()
  if (!storage) return createInitialState()

  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()

    const parsed = JSON.parse(raw)
    if (!parsed || parsed.version !== STATE_VERSION) return createInitialState()

    // Mezclamos con el estado inicial para completar claves que pudieran
    // faltar si el formato creció sin cambiar de versión.
    return { ...createInitialState(), ...parsed }
  } catch {
    // JSON corrupto: lo descartamos y arrancamos de cero.
    return createInitialState()
  }
}

/**
 * Guarda el estado en localStorage. Si falla (sin espacio, modo privado,
 * storage bloqueado), la maqueta sigue funcionando en memoria.
 */
function persist(state) {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Tragamos el error a propósito: perder la persistencia no debe romper la UI.
  }
}

/** Estado actual en memoria. Se inicializa leyendo lo que haya en localStorage. */
let state = loadState()

/** Conjunto de funciones a avisar cuando el estado cambia. */
const listeners = new Set()

/** Devuelve el estado actual (solo lectura: no lo modifiques a mano). */
export function getState() {
  return state
}

/**
 * Aplica un cambio de estado.
 *
 * `updater` puede ser:
 *   - una función `(estadoActual) => estadoNuevo`, o
 *   - directamente el objeto nuevo.
 *
 * Si el estado no cambió (misma referencia), no guarda ni notifica.
 * Escribir siempre un objeto nuevo evita mutaciones silenciosas que React
 * no detectaría.
 */
export function setState(updater) {
  const nextState = typeof updater === 'function' ? updater(state) : updater
  if (nextState === state) return

  state = nextState
  persist(state)
  notify()
}

/** Ejecuta a todos los suscriptores. */
function notify() {
  listeners.forEach((listener) => listener())
}

/**
 * Registra una función que se ejecuta cada vez que cambia el estado.
 * Devuelve una función para desuscribirse (React la usa al desmontar).
 */
export function subscribe(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Borra lo guardado en localStorage y vuelve al estado inicial.
 * Útil para "reiniciar la maqueta" durante una demostración.
 */
export function resetState() {
  const storage = getStorage()
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY)
    } catch {
      // Si no se puede borrar, igual reseteamos el estado en memoria.
    }
  }
  state = createInitialState()
  notify()
}

/* ==========================================================================
   Acciones de órdenes
   Son las únicas funciones que modifican las órdenes del estado. Las reglas
   (cómo se arma un pedido, cuándo es editable, cómo se deriva el estado) viven
   en src/orders.js; acá solo se aplican sobre el estado y se persiste.
   Las primeras son del cliente consumidor (enviar pedido, editar, pedir
   cuenta, pagar); las siguientes son del cliente administrador (mandar a
   preparar, despachar, cobrar).
   ========================================================================== */

/**
 * Envía al local los productos del carrito de una mesa.
 *
 * `cartItems` es `[{ productoId, cantidad }]`.
 *   - Si la mesa no tiene orden abierta, crea una nueva (con su número).
 *   - Si ya tiene una orden abierta, agrega los pedidos a esa misma orden.
 *   - Si la cuenta ya fue solicitada, no deja agregar más pedidos.
 *
 * Devuelve `true` si aplicó el envío y `false` si lo ignoró.
 */
export function sendOrder(mesaId, cartItems) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) return false

  const ahora = Date.now()
  let aplicado = false

  setState((prev) => {
    const mesaExiste = prev.mesas.some((mesa) => mesa.id === mesaId)
    if (!mesaExiste) return prev

    const ordenActiva = getActiveOrderForTable(prev.ordenes, mesaId)
    if (ordenActiva && ordenActiva.cuentaSolicitada) return prev

    if (ordenActiva) {
      // La mesa ya tiene cuenta abierta: los productos enviados se suman
      // como pedidos nuevos (pendientes) dentro de esa misma orden.
      const { pedidos, secuenciaPedidos } = buildPedidos({
        ordenId: ordenActiva.id,
        cartItems,
        ahora,
        secuenciaInicial: ordenActiva.secuenciaPedidos,
      })

      aplicado = true
      return {
        ...prev,
        ordenes: prev.ordenes.map((orden) =>
          orden.id === ordenActiva.id
            ? {
                ...orden,
                pedidos: [...orden.pedidos, ...pedidos],
                secuenciaPedidos,
              }
            : orden,
        ),
      }
    }

    // Primera ronda de la mesa: se crea la orden (la cuenta).
    const numero = prev.proximoNumeroOrden
    const ordenId = `orden-${numero}`
    const { pedidos, secuenciaPedidos } = buildPedidos({
      ordenId,
      cartItems,
      ahora,
    })

    aplicado = true
    return {
      ...prev,
      ordenes: [
        ...prev.ordenes,
        {
          id: ordenId,
          numero,
          mesaId,
          pedidos,
          creadaEn: ahora,
          cuentaSolicitada: false,
          cuentaSolicitadaEn: null,
          cerradaEn: null,
          secuenciaPedidos,
        },
      ],
      proximoNumeroOrden: numero + 1,
    }
  })

  return aplicado
}

/**
 * Cambia la cantidad de un pedido. Solo se permite si la orden está abierta,
 * sin cuenta pedida, y el pedido todavía está pendiente (no empezó a prepararse).
 */
export function updateOrderItemQuantity(orderId, itemId, cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1) return

  setState((prev) => {
    const orden = prev.ordenes.find((item) => item.id === orderId)
    if (!orden) return prev

    const pedido = orden.pedidos.find((item) => item.id === itemId)
    if (!pedido || !isPedidoEditable(orden, pedido)) return prev
    if (pedido.cantidad === cantidad) return prev

    return {
      ...prev,
      ordenes: prev.ordenes.map((item) =>
        item.id !== orderId
          ? item
          : {
              ...item,
              pedidos: item.pedidos.map((p) =>
                p.id !== itemId ? p : { ...p, cantidad },
              ),
            },
      ),
    }
  })
}

/**
 * Quita un pedido de la orden (por ejemplo, el cliente se arrepintió antes
 * de que empiece la preparación). Si era el último pedido de la orden, la
 * orden se elimina y la mesa vuelve a quedar libre.
 */
export function removeOrderItem(orderId, itemId) {
  setState((prev) => {
    const orden = prev.ordenes.find((item) => item.id === orderId)
    if (!orden) return prev

    const pedido = orden.pedidos.find((item) => item.id === itemId)
    if (!pedido || !isPedidoEditable(orden, pedido)) return prev

    const pedidosRestantes = orden.pedidos.filter((item) => item.id !== itemId)

    // Si no queda nada en la orden, se descarta la orden completa.
    if (pedidosRestantes.length === 0) {
      return {
        ...prev,
        ordenes: prev.ordenes.filter((item) => item.id !== orderId),
      }
    }

    return {
      ...prev,
      ordenes: prev.ordenes.map((item) =>
        item.id !== orderId ? item : { ...item, pedidos: pedidosRestantes },
      ),
    }
  })
}

/**
 * El cliente pide la cuenta. A partir de acá la orden queda bloqueada para
 * edición y el local la ve como "lista para cobro".
 */
export function requestBill(orderId) {
  const ahora = Date.now()

  setState((prev) => {
    const orden = prev.ordenes.find((item) => item.id === orderId)
    if (!orden || orden.cerradaEn || orden.cuentaSolicitada) return prev
    if (orden.pedidos.length === 0) return prev

    return {
      ...prev,
      ordenes: prev.ordenes.map((item) =>
        item.id !== orderId
          ? item
          : { ...item, cuentaSolicitada: true, cuentaSolicitadaEn: ahora },
      ),
    }
  })
}

/**
 * Cierra la orden después de pagar (en la maqueta el pago es simulado).
 * La mesa queda libre: las órdenes cerradas se guardan como historial y ya
 * no cuentan como orden activa.
 */
export function payOrder(orderId) {
  const ahora = Date.now()

  setState((prev) => {
    const orden = prev.ordenes.find((item) => item.id === orderId)
    if (!orden || orden.cerradaEn) return prev

    return {
      ...prev,
      ordenes: prev.ordenes.map((item) =>
        item.id !== orderId
          ? item
          : {
              ...item,
              cuentaSolicitada: true,
              cuentaSolicitadaEn: item.cuentaSolicitadaEn ?? ahora,
              cerradaEn: ahora,
            },
      ),
    }
  })
}

/* ------------ Acciones del cliente administrador (mostrador) ------------ */

/**
 * Manda a preparar pedidos de una orden.
 *
 * `pedidoIds` es opcional:
 *   - si se pasa un array, se mandan a preparar solo esos pedidos (un array
 *     vacío no cambia nada);
 *   - si se omite (`undefined`), se mandan todos los pedidos pendientes.
 *
 * Solo los pedidos en estado pendiente cambian; los demás se dejan igual.
 * Se registra el momento en que empezó la preparación (preparacionIniciadaEn).
 */
export function prepareOrderItems(orderId, pedidoIds) {
  const ahora = Date.now()

  setState((prev) => {
    const orden = prev.ordenes.find((item) => item.id === orderId)
    if (!orden || orden.cerradaEn) return prev

    // null (pedidoIds undefined) significa "todos los pendientes";
    // un array — aunque esté vacío — limita la acción a esos ids.
    const ids = pedidoIds === undefined ? null : new Set(pedidoIds)
    let cambio = false

    const pedidos = orden.pedidos.map((pedido) => {
      if (pedido.estado !== PEDIDO_PENDIENTE) return pedido
      if (ids && !ids.has(pedido.id)) return pedido
      cambio = true
      return {
        ...pedido,
        estado: PEDIDO_EN_PREPARACION,
        preparacionIniciadaEn: ahora,
      }
    })

    if (!cambio) return prev

    return {
      ...prev,
      ordenes: prev.ordenes.map((item) =>
        item.id === orderId ? { ...item, pedidos } : item,
      ),
    }
  })
}

/**
 * Marca pedidos como despachados (entregados en la mesa).
 *
 * Se permite despachar tanto un pedido en preparación como uno pendiente:
 * los productos que no requieren preparación (bebidas envasadas, facturas)
 * pueden salir directo de pendiente a despachado.
 *
 * `pedidoIds` funciona igual que en prepareOrderItems: si se omite, se
 * despachan todos los pedidos no despachados; si es un array, solo esos
 * (un array vacío no cambia nada).
 */
export function dispatchOrderItems(orderId, pedidoIds) {
  const ahora = Date.now()

  setState((prev) => {
    const orden = prev.ordenes.find((item) => item.id === orderId)
    if (!orden || orden.cerradaEn) return prev

    const ids = pedidoIds === undefined ? null : new Set(pedidoIds)
    let cambio = false

    const pedidos = orden.pedidos.map((pedido) => {
      if (pedido.estado === PEDIDO_DESPACHADO) return pedido
      if (ids && !ids.has(pedido.id)) return pedido
      cambio = true
      return { ...pedido, estado: PEDIDO_DESPACHADO, despachadoEn: ahora }
    })

    if (!cambio) return prev

    return {
      ...prev,
      ordenes: prev.ordenes.map((item) =>
        item.id === orderId ? { ...item, pedidos } : item,
      ),
    }
  })
}

/**
 * Cobra la orden y libera la mesa.
 *
 * Registra quién cobró (mozo del salón) y la propina para esa persona, y
 * guarda en `cobro` el total cobrado como foto del momento. Cierra la orden
 * (`cerradaEn`), así que la mesa vuelve a quedar libre.
 *
 * Se ignora si: la orden no existe o ya está cerrada, el mozo no pertenece
 * al salón, o la propina no es un entero mayor o igual a cero.
 */
export function chargeOrder(orderId, { mozoId, propina } = {}) {
  const ahora = Date.now()

  setState((prev) => {
    const orden = prev.ordenes.find((item) => item.id === orderId)
    if (!orden || orden.cerradaEn) return prev

    const mozo = prev.mozos.find((item) => item.id === mozoId)
    if (!mozo) return prev
    if (!Number.isInteger(propina) || propina < 0) return prev
    if (orden.pedidos.length === 0) return prev

    return {
      ...prev,
      ordenes: prev.ordenes.map((item) =>
        item.id !== orderId
          ? item
          : {
              ...item,
              cuentaSolicitada: true,
              cuentaSolicitadaEn: item.cuentaSolicitadaEn ?? ahora,
              cerradaEn: ahora,
              cobro: {
                mozoId: mozo.id,
                mozoNombre: mozo.nombre,
                propina,
                total: getOrderTotal(item),
                cobradaEn: ahora,
              },
            },
      ),
    }
  })
}

/**
 * Hook de React para leer el store desde un componente.
 *
 * Uso típico:
 *   const state = useStore()
 *   const cantidad = useStore((s) => s.ordenes.length)
 *
 * Importante: el selector debe devolver un valor "estable", es decir un
 * primitivo o una referencia que ya vive dentro del estado. Si el selector
 * crea un objeto nuevo en cada llamada (por ejemplo `s => ({ ...s })`),
 * React entra en un bucle de re-renderizados.
 */
export function useStore(selector = (snapshot) => snapshot) {
  const getSnapshot = () => selector(getState())
  // El tercer argumento es el "snapshot" para renderizado en servidor; acá es
  // el mismo estado (la maqueta es 100% cliente, pero los tests lo usan).
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

// Sincronización entre pestañas: si otra pestaña guarda un estado nuevo,
// releemos lo guardado y avisamos a los componentes de esta pestaña.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    state = loadState()
    notify()
  })
}
