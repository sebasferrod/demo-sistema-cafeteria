/**
 * AdminMockup.jsx — página de la maqueta del cliente administrador.
 *
 * Igual que la del consumidor: por ahora solo anuncia las funciones que
 * se van a implementar en las próximas entregas.
 */
import PlaceholderPage from './PlaceholderPage.jsx'

/** Funciones previstas para el cliente administrador, según el anteproyecto. */
const FEATURES = [
  'Mapa de mesas con colores por estado: verde libre, rojo pedido sin atender, magenta en preparación, cian despachado.',
  'Cola de pedidos ordenada por antigüedad, con número de mesa, número de orden, hora y tiempo de espera.',
  'Panel de la orden a pantalla completa, con pedidos pendientes, en preparación, despachados y montos.',
  'Mandar a preparar y marcar como despachado, de manera individual o grupal.',
  'Mesas unidas (esclavas), cancelaciones, descuentos y propina al mozo.',
]

export default function AdminMockup() {
  return (
    <PlaceholderPage
      icon="🧑‍🍳"
      title="Cliente administrador"
      intro="El mostrador del local: desde acá se ven las mesas, se empujan los pedidos a preparación, se despachan y se cobra. La maqueta muestra el mismo circuito con datos simulados en el navegador."
      features={FEATURES}
    />
  )
}
