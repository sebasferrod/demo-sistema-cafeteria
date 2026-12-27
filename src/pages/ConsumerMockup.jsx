/**
 * ConsumerMockup.jsx — maqueta del cliente consumidor.
 *
 * Es la página que en el local real abriría el cliente al escanear el QR de
 * su mesa. Como la maqueta no tiene QR, la mesa se elige por la URL:
 *   /#/consumidor?mesa=3
 * (el `?mesa=3` es el equivalente al QR de la mesa 3).
 *
 * La página resuelve la mesa y delega el resto en dos componentes:
 *   - <TablePicker />   si no hay mesa válida en la URL;
 *   - <ConsumerApp />   con la mesa ya resuelta.
 */
import { Link, useSearchParams } from 'react-router-dom'
import { getActiveOrderForTable, getMasterTableId } from '../orders.js'
import { useStore } from '../store.js'
import ConsumerApp from '../components/consumer/ConsumerApp.jsx'
import TablePicker from '../components/consumer/TablePicker.jsx'
import '../../styles/consumer.css'

export default function ConsumerMockup() {
  const state = useStore()
  // useSearchParams lee y escribe los parámetros de la URL (?mesa=3).
  const [searchParams, setSearchParams] = useSearchParams()
  const mesaParam = searchParams.get('mesa')

  // Acepta tanto el número de mesa (?mesa=3) como el id (?mesa=mesa-3).
  const mesa = state.mesas.find(
    (item) => String(item.numero) === String(mesaParam) || item.id === mesaParam,
  )

  if (!mesa) {
    // Sin mesa en la URL: se muestra el selector (como el QR de cada mesa).
    const mesas = state.mesas.map((item) => ({
      ...item,
      // Una mesa esclava está ocupada si lo está su mesa principal.
      ocupada: Boolean(
        getActiveOrderForTable(state.ordenes, getMasterTableId(state.mesas, item.id)),
      ),
    }))

    return (
      <div className="consumer">
        <TablePicker
          mesas={mesas}
          onSelect={(elegida) => setSearchParams({ mesa: String(elegida.numero) })}
        />
        <Link to="/" className="back-link">
          ← Volver a la portada
        </Link>
      </div>
    )
  }

  // `key={mesa.id}` hace que React monte un ConsumerApp nuevo al cambiar de
  // mesa: así el carrito local arranca vacío y no se mezclan mesas.
  return (
    <ConsumerApp
      key={mesa.id}
      mesa={mesa}
      onChangeTable={() => setSearchParams({})}
    />
  )
}
