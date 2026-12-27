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
