/**
 * Catalog.jsx — el menú del local.
 *
 * Muestra las categorías como pestañas y los productos de la categoría
 * elegida. Cada producto se agrega o quita del carrito (que vive en
 * ConsumerApp); este componente no modifica el store directamente.
 */
import { useState } from 'react'
import { formatPrice } from '../../lib/format.js'

/** Pestaña especial que muestra todas las categorías juntas. */
const TODAS = 'todas'

export default function Catalog({ categorias, productos, cart, onAdd, onRemove, disabled }) {
  // Categoría elegida. Es estado local del componente: no se guarda.
  const [categoriaActiva, setCategoriaActiva] = useState(TODAS)

  const filtrados =
    categoriaActiva === TODAS
      ? productos
      : productos.filter((producto) => producto.categoria === categoriaActiva)

  return (
    <section className="catalog" aria-label="Menú">
      <h2>Menú</h2>

      <div className="catalog__tabs">
        <button
          type="button"
          className={categoriaActiva === TODAS ? 'tab tab--active' : 'tab'}
          onClick={() => setCategoriaActiva(TODAS)}
        >
          Todas
        </button>
        {categorias.map((categoria) => (
          <button
            key={categoria.id}
            type="button"
            className={categoriaActiva === categoria.id ? 'tab tab--active' : 'tab'}
            onClick={() => setCategoriaActiva(categoria.id)}
          >
            {categoria.nombre}
          </button>
        ))}
      </div>

      {disabled && (
        <p className="catalog__blocked">
          La cuenta ya está pedida: no se pueden agregar más productos.
        </p>
      )}

      <ul className="catalog__grid">
        {filtrados.map((producto) => {
          const cantidad = cart[producto.id] ?? 0

          return (
            <li key={producto.id} className="product-card">
              <span className="product-card__emoji" aria-hidden="true">
                {producto.emoji}
              </span>
              <div>
                <h3>{producto.nombre}</h3>
                <p>{producto.descripcion}</p>
              </div>

              <div className="product-card__footer">
                <span className="product-card__price">{formatPrice(producto.precio)}</span>

                {cantidad > 0 ? (
                  <div className="quantity">
                    <button
                      type="button"
                      onClick={() => onRemove(producto.id)}
                      disabled={disabled}
                      aria-label={`Quitar uno de ${producto.nombre}`}
                    >
                      −
                    </button>
                    <span aria-label={`${cantidad} en el carrito`}>{cantidad}</span>
                    <button
                      type="button"
                      onClick={() => onAdd(producto.id)}
                      disabled={disabled}
                      aria-label={`Agregar uno de ${producto.nombre}`}
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="button button--primary button--sm"
                    onClick={() => onAdd(producto.id)}
                    disabled={disabled}
                  >
                    Agregar
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
