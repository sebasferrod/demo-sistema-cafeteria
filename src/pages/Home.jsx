/**
 * Home.jsx — portada de la maqueta.
 *
 * Muestra:
 *   - Una presentación breve del proyecto.
 *   - Las tarjetas de acceso a las dos maquetas (consumidor y administrador).
 *   - Un panel con el estado guardado en el navegador y un botón para
 *     reiniciarlo, útil durante una demostración.
 *
 * Este archivo también sirve de ejemplo de cómo un componente React lee y
 * modifica el store: `useStore()` lee el estado y se re-renderiza solo
 * cuando cambia; `resetState()` lo vuelve al estado inicial.
 */
import { Link } from 'react-router-dom'
import productosData from '../../data/productos.json'
import { resetState, useStore } from '../store.js'

/** Datos de las tarjetas de acceso. El texto es la promesa de cada maqueta. */
const MOCKUPS = [
  {
    to: '/consumidor',
    icon: '📱',
    title: 'Cliente consumidor',
    text: 'Lo que ve el cliente al escanear el QR de su mesa: menú, selección de productos, envío del pedido y solicitud de la cuenta.',
    ready: true,
    status: 'Disponible',
  },
  {
    to: '/administrador',
    icon: '🧑‍🍳',
    title: 'Cliente administrador',
    text: 'El mapa de mesas con sus estados, la cola de pedidos ordenada por antigüedad y el detalle de cada orden.',
    ready: false,
    status: 'Próximamente',
  },
]

export default function Home() {
  // `state` es el estado completo del local guardado en localStorage.
  const state = useStore()

  /** Pide confirmación antes de borrar los datos de la maqueta. */
  function handleReset() {
    const confirmed = window.confirm(
      '¿Borrar los datos guardados en este navegador y volver al estado inicial?',
    )
    if (confirmed) resetState()
  }

  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">Maqueta interactiva</p>
        <h1>Sistema de gestión para cafeterías, bares y restaurantes</h1>
        <p className="hero__text">
          Un cliente web para que cada mesa pida desde su celular y un cliente administrador
          para el local. Esta maqueta es estática: no tiene servidor ni base de datos, y guarda
          todo en el navegador del visitante para poder mostrar el proyecto sin instalar nada.
        </p>
      </section>

      <section className="cards" aria-label="Maquetas disponibles">
        {MOCKUPS.map((mockup) => (
          <Link key={mockup.to} to={mockup.to} className="card">
            <span className="card__icon" aria-hidden="true">
              {mockup.icon}
            </span>
            <h2 className="card__title">{mockup.title}</h2>
            <p className="card__text">{mockup.text}</p>
            <span className={mockup.ready ? 'tag tag--ready' : 'tag'}>{mockup.status}</span>
            <span className="card__cta">Abrir maqueta →</span>
          </Link>
        ))}
      </section>

      <section className="panel" aria-label="Estado de la maqueta">
        <div className="stats">
          <div className="stat">
            <span className="stat__value">{state.mesas.length}</span>
            <span className="stat__label">mesas del salón</span>
          </div>
          <div className="stat">
            <span className="stat__value">{state.mozos.length}</span>
            <span className="stat__label">mozos</span>
          </div>
          <div className="stat">
            <span className="stat__value">{productosData.productos.length}</span>
            <span className="stat__label">productos en el catálogo</span>
          </div>
          <div className="stat">
            <span className="stat__value">{state.ordenes.length}</span>
            <span className="stat__label">órdenes registradas</span>
          </div>
        </div>

        <button type="button" className="button button--ghost" onClick={handleReset}>
          Reiniciar datos de la maqueta
        </button>
      </section>
    </div>
  )
}
