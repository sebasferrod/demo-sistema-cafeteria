/**
 * AddItemsForm.jsx — formulario del mostrador para agregar pedidos a la orden.
 *
 * Es el "modo clásico de la cafetería" del anteproyecto: el mozo carga lo que
 * el cliente le pide y el pedido se suma a la orden de la mesa como un pedido
 * nuevo (pendiente). El componente solo arma los datos; quien lo usa (el
 * panel de la orden) llama a `sendOrder` del store.
 */
import { useState } from 'react'
import { getProductos } from '../../orders.js'

export default function AddItemsForm({ onAdd, disabled }) {
  const productos = getProductos()
  const [productoId, setProductoId] = useState(productos[0]?.id ?? '')
  const [cantidad, setCantidad] = useState('1')

  function handleSubmit(event) {
    event.preventDefault()

    const cantidadNumero = Number(cantidad)
    if (!Number.isInteger(cantidadNumero) || cantidadNumero < 1) return

    onAdd([{ productoId, cantidad: cantidadNumero }])
    setCantidad('1')
  }

  return (
    <form className="add-items" onSubmit={handleSubmit}>
      <h3>Agregar pedidos a la orden</h3>

      <div className="add-items__fields">
        <label className="field">
          <span>Producto</span>
          <select
            value={productoId}
            onChange={(event) => setProductoId(event.target.value)}
            disabled={disabled}
          >
            {productos.map((producto) => (
              <option key={producto.id} value={producto.id}>
                {producto.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="field field--qty">
          <span>Cantidad</span>
          <input
            type="number"
            min="1"
            step="1"
            value={cantidad}
            onChange={(event) => setCantidad(event.target.value)}
            disabled={disabled}
          />
        </label>

        <button
          type="submit"
          className="button button--ghost button--sm"
          disabled={disabled || !productoId}
        >
          Agregar a la orden
        </button>
      </div>

      {disabled && (
        <p className="charge__note">
          La cuenta ya está pedida: no se pueden agregar más pedidos.
        </p>
      )}
    </form>
  )
}
