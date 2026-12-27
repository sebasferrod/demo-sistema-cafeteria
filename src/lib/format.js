/**
 * format.js — utilidades para mostrar datos al usuario.
 */

/**
 * Formateador de moneda: pesos argentinos, sin centavos.
 * Se crea una sola vez (es lo recomendado por MDN: crear un
 * Intl.NumberFormat es caro y conviene reutilizarlo).
 */
const priceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

/**
 * Convierte un número en texto de moneda argentina.
 * Ejemplo: 1800 → "$ 1.800" (el espacio es no separable).
 */
export function formatPrice(value) {
  return priceFormatter.format(value)
}

/** Formateador de hora del día (HH:MM, 24 horas). */
const clockFormatter = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/**
 * Convierte una marca de tiempo (milisegundos) en la hora local "HH:MM".
 * Ejemplo: la hora en que se hizo un pedido para mostrarla en la cola.
 */
export function formatClockTime(timestamp) {
  return clockFormatter.format(new Date(timestamp))
}

/**
 * Tiempo transcurrido entre dos marcas de tiempo, legible para la cola:
 *   - menos de 1 minuto  → "menos de 1 min"
 *   - hasta 59 minutos   → "20 min"
 *   - una hora o más     → "1 h 15 min"
 * Si `ahora` es anterior a `desde` (relojes desfasados), devuelve el mínimo.
 */
export function formatElapsed(desde, ahora) {
  const segundos = Math.max(0, Math.floor((ahora - desde) / 1000))
  if (segundos < 60) return 'menos de 1 min'

  const minutos = Math.floor(segundos / 60)
  if (minutos < 60) return `${minutos} min`

  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return `${horas} h ${String(resto).padStart(2, '0')} min`
}
