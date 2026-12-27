/**
 * ConsumerMockup.jsx — página de la maqueta del cliente consumidor.
 *
 * Por ahora solo muestra las funciones que se van a implementar.
 * Cuando llegue el turno de esta maqueta, su contenido reemplaza al
 * <PlaceholderPage />.
 */
import PlaceholderPage from './PlaceholderPage.jsx'

/** Funciones previstas para el cliente consumidor, según el anteproyecto. */
const FEATURES = [
  'Menú con categorías y productos cargados desde data/productos.json.',
  'Selección de productos por mesa (cada mesa tiene su QR que abre esta página).',
  'Cola de productos elegidos antes de enviar el pedido a cocina.',
  'Edición del pedido mientras la preparación no haya comenzado.',
  'Pedido de la cuenta y cierre de la orden.',
  'Pago con Mercado Pago (esta parte se muestra simulada en la maqueta).',
]

export default function ConsumerMockup() {
  return (
    <PlaceholderPage
      icon="📱"
      title="Cliente consumidor"
      intro="El cliente escanea el QR de su mesa, arma su pedido desde el celular y lo envía. Acá vas a ver ese recorrido completo en una versión adaptada a un sitio estático."
      features={FEATURES}
    />
  )
}
