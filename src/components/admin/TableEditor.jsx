/**
 * TableEditor.jsx — editor del mapa de mesas del salón.
 *
 * Permite lo que pide el anteproyecto: modificar cada recuadro del mapa
 * (número, cantidad de sillas y posición) y agregar o eliminar mesas.
 * Los datos se guardan en el store (localStorage); las validaciones de
 * verdad las hace el store (`addTable`, `updateTable`, `removeTable`).
 *
 * Los campos de cada fila no son controlados: se aplican al perder el foco
 * (onBlur), así el store no se actualiza en cada tecla.
 */
import { useState } from 'react'

/** Valores iniciales del formulario de alta. */
const NUEVA_MESA_VACIA = { numero: '', sillas: '4', fila: '', columna: '' }

export default function TableEditor({ mesas, onAdd, onUpdate, onRemove, onClose }) {
  const [nueva, setNueva] = useState(NUEVA_MESA_VACIA)
  const [error, setError] = useState('')

  /** Valida el formulario de alta y agrega la mesa. */
  function handleAdd(event) {
    event.preventDefault()

    const datos = {
      numero: Number(nueva.numero),
      sillas: Number(nueva.sillas),
      fila: Number(nueva.fila),
      columna: Number(nueva.columna),
    }

    const enterosValidos = Object.values(datos).every(
      (valor) => Number.isInteger(valor) && valor >= 1,
    )
    if (!enterosValidos) {
      setError('Completá número, sillas, fila y columna con números enteros mayores a cero.')
      return
    }
    if (datos.sillas > 20) {
      setError('La cantidad de sillas debe ser como máximo 20.')
      return
    }
    if (mesas.some((mesa) => mesa.numero === datos.numero)) {
      setError(`Ya existe una mesa con el número ${datos.numero}.`)
      return
    }

    setError('')
    onAdd(datos)
    setNueva(NUEVA_MESA_VACIA)
  }

  /**
   * Actualiza un campo de la mesa cuando el input pierde el foco.
   * Si el valor no es válido, devuelve el input a su valor anterior en
   * pantalla (el store, de todos modos, también lo rechazaría).
   */
  function handleBlur(mesa, campo, event) {
    const valor = Number(event.target.value)
    const maximo = campo === 'sillas' ? 20 : Infinity

    if (
      !Number.isInteger(valor) ||
      valor < 1 ||
      valor > maximo ||
      valor === mesa[campo]
    ) {
      event.target.value = mesa[campo]
      return
    }

    onUpdate(mesa.id, { [campo]: valor })
  }

  return (
    <div className="order-panel-backdrop" role="presentation">
      <div
        className="order-panel table-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mapa-titulo"
      >
        <header className="order-panel__header">
          <div>
            <p className="eyebrow">Mostrador</p>
            <h2 id="mapa-titulo" className="order-panel__title">
              Editar mapa de mesas
            </h2>
          </div>
          <button type="button" className="button button--ghost" onClick={onClose}>
            Volver al mapa
          </button>
        </header>

        <ul className="table-editor__list">
          {mesas.map((mesa) => (
            <li key={mesa.id} className="table-editor__row">
              <span className="table-editor__id">{mesa.id}</span>

              <label className="field field--tiny">
                <span>Número</span>
                <input
                  key={`numero-${mesa.numero}`}
                  type="number"
                  min="1"
                  step="1"
                  defaultValue={mesa.numero}
                  onBlur={(event) => handleBlur(mesa, 'numero', event)}
                />
              </label>

              <label className="field field--tiny">
                <span>Sillas</span>
                <input
                  key={`sillas-${mesa.sillas}`}
                  type="number"
                  min="1"
                  max="20"
                  step="1"
                  defaultValue={mesa.sillas}
                  onBlur={(event) => handleBlur(mesa, 'sillas', event)}
                />
              </label>

              <label className="field field--tiny">
                <span>Fila</span>
                <input
                  key={`fila-${mesa.fila}`}
                  type="number"
                  min="1"
                  step="1"
                  defaultValue={mesa.fila}
                  onBlur={(event) => handleBlur(mesa, 'fila', event)}
                />
              </label>

              <label className="field field--tiny">
                <span>Columna</span>
                <input
                  key={`columna-${mesa.columna}`}
                  type="number"
                  min="1"
                  step="1"
                  defaultValue={mesa.columna}
                  onBlur={(event) => handleBlur(mesa, 'columna', event)}
                />
              </label>

              <button
                type="button"
                className="button button--ghost button--xs"
                onClick={() => onRemove(mesa.id)}
                title="Solo se puede eliminar una mesa libre y sin esclavas"
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>

        <form className="table-editor__add" onSubmit={handleAdd}>
          <h3>Agregar mesa</h3>

          <div className="charge__fields">
            <label className="field field--tiny">
              <span>Número</span>
              <input
                type="number"
                min="1"
                step="1"
                value={nueva.numero}
                onChange={(event) => setNueva({ ...nueva, numero: event.target.value })}
              />
            </label>

            <label className="field field--tiny">
              <span>Sillas</span>
              <input
                type="number"
                min="1"
                max="20"
                step="1"
                value={nueva.sillas}
                onChange={(event) => setNueva({ ...nueva, sillas: event.target.value })}
              />
            </label>

            <label className="field field--tiny">
              <span>Fila</span>
              <input
                type="number"
                min="1"
                step="1"
                value={nueva.fila}
                onChange={(event) => setNueva({ ...nueva, fila: event.target.value })}
              />
            </label>

            <label className="field field--tiny">
              <span>Columna</span>
              <input
                type="number"
                min="1"
                step="1"
                value={nueva.columna}
                onChange={(event) => setNueva({ ...nueva, columna: event.target.value })}
              />
            </label>
          </div>

          {error && (
            <p className="charge__error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="button button--primary button--sm">
            Agregar mesa
          </button>
        </form>
      </div>
    </div>
  )
}
