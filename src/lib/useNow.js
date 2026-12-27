import { useEffect, useState } from 'react'

/**
 * useNow — devuelve la hora actual y se actualiza cada `intervalMs`.
 *
 * Lo usa la cola de pedidos del administrador para que el tiempo de espera
 * de cada tarjeta avance en vivo, sin necesidad de recargar la página.
 *
 * Cómo funciona:
 *   - `useState` guarda el último valor de Date.now().
 *   - `useEffect` crea un intervalo con setInterval y devuelve una función
 *     de limpieza; React la ejecuta cuando el componente se desmonta para
 *     que el intervalo no quede corriendo para siempre.
 */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  return now
}
