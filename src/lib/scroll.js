/**
 * scroll.js — lógica de la barra superior al hacer scroll.
 *
 * Regla:
 *   - cerca del tope de la página (menos de SCROLL_TOPE px) la barra SIEMPRE
 *     se ve (ahí está la navegación principal);
 *   - si el visitante baja más de SCROLL_UMBRAL px de un evento al siguiente,
 *     la barra se oculta para no tapar el contenido (por ejemplo, la sección
 *     del pedido en celular);
 *   - si sube más de SCROLL_UMBRAL px, vuelve a mostrarse;
 *   - los movimientos chicos no cambian nada (evita parpadeos).
 *
 * Devuelve 'mostrar', 'ocultar' o null (sin cambios). Es lógica pura para
 * poder testearla sin navegador; el listener del scroll vive en TopMenu.jsx.
 */

/** Por debajo de esta posición (px) la barra se muestra siempre. */
export const SCROLL_TOPE = 80

/** Movimiento mínimo (px) entre dos eventos para reaccionar. */
export const SCROLL_UMBRAL = 6

export function decisionMenu(actualY, ultimoY) {
  if (actualY < SCROLL_TOPE) return 'mostrar'

  const delta = actualY - ultimoY
  if (delta > SCROLL_UMBRAL) return 'ocultar'
  if (delta < -SCROLL_UMBRAL) return 'mostrar'
  return null
}
