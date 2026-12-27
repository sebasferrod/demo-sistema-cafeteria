# Maqueta del cliente administrador — núcleo

Feature: maqueta del cliente administrador (mostrador): mapa de mesas con colores por estado, cola de pedidos por antigüedad con tiempo de espera en vivo, panel de la orden a pantalla completa con acciones individuales y grupales de preparar/despachar, y cobro con mozo y propina.
Alcance: núcleo (puntos 1–6 de la propuesta). Extras (mesas esclavas, edición del mapa, agregar pedidos desde el mostrador, cancelaciones y descuentos) quedan para un entregable posterior por decisión del usuario.
Estado: núcleo implementado y documentado (T1–T8); pendiente la verificación final (T9). Git: lo maneja el usuario (no commiteo).

## Specs

- S1. Mapa de mesas y colores: "En el programa hay un mapa de las mesas. Estas cambian de color si estan disponibles, ocupadas, pedido pendiente de hacer, pedido pendiente de entregar, lista para cobro. El administrador permite modificar el mapa, cada recuadro que representa la mesa con su cantidad de sillas. [...] Los colores de las mesas segun su estado son:
- Verde: libre.
- Rojo: pedido sin atender.
- Magenta: pedido en preparacion.
- Cian: pedido despachado." (anteproyecto.md)
- S2. Panel de la orden: "Cuando se hace click en una mesa se muestra la orden actual en grande tapando todo el mapa. En ella se ven los pedidos despachados, en preparacion y pendientes. Tambien se ve los precios de cada uno y el monto total acumulado de los pedidos despachados y los montos individuales de los pendientes y en preparacion." (anteproyecto.md)
- S3. Cola de pedidos: "Al costado izquierdo habria una lista que seria una cola por tiempo de cada pedido pendiente, mostrando arriba los pedidos mas antiguos y abajo los mas recientes. Cada tarjeta de cada pedido diria su numero de mesa, numero de orden, hora de pedido y el tiempo que esta esperando. Cuando se despacha un pedido este sale de la cola." (anteproyecto.md)
- S4. Menú contextual y acciones individuales/grupales: "Cuando se hace click a un pedido sale un menu contextual contraible, justo encima del mapa de mesas, tapandolo totalmente. Este dice cada pedido que se hizo en la mesa, con la posibilidad de mandar a preparar de manera individual o a todo el grupo. Cuando el mozo vuelve de entregar los pedidos de la orden se marcan como despachados, de manera individual o grupal." (anteproyecto.md)
- S5. Cobro con mozo y propina: "Cuando se cierra una orden, se puede declarar la propina del moso, cual moso o camarera y el monto especifico del pago que es para este/a." (anteproyecto.md)
- S6. Circuito por mesa: "Mesa solicita pedido >> Se indica que se esta preparando >> Se indica que se despacho >> ... >> se notifica pedido de cuenta >> Se cobra y libera la mesa." y "Este sistema seria paralelo para las distintas mesas." (anteproyecto.md)
- S7. Fuera de alcance de este entregable (elegido por el usuario): mesas esclavas, edición del mapa, agregar pedidos a una orden desde el mostrador, cancelaciones y descuentos.

## Tasks

- [x] T1 — Reglas puras del administrador en `src/orders.js`: `getTableState`, `getPendingQueue` y constantes de estado de mesa + tests.
- [x] T2 — Acciones de mostrador en `src/store.js`: `prepareOrderItems`, `dispatchOrderItems`, `chargeOrder` + tests.
- [x] T3 — Formato de hora y tiempo de espera (`src/lib/format.js`), hook `useNow` (`src/lib/useNow.js`) + tests de formato.
- [x] T4 — Mapa de mesas con colores y leyenda (`src/components/admin/TableMap.jsx`).
- [x] T5 — Cola de pedidos por antigüedad con tiempo en vivo (`src/components/admin/OrdersQueue.jsx`).
- [x] T6 — Panel de la orden a pantalla completa: estados, precios, acciones individuales/grupales y cobro con mozo y propina (`src/components/admin/OrderPanel.jsx`, `src/pages/AdminMockup.jsx`).
- [x] T7 — Estilos del administrador (`styles/admin.css`), portada actualizada y eliminación de `PlaceholderPage.jsx` (queda sin uso).
- [x] T8 — Documentación: README, `docs/features-proyecto-real.md`, `docs/decisiones-maqueta.md`, `docs/guia-lectura-codigo.md`.
- [x] T9 — Verificación: tests, build, preview y mensajes de commit.

## Log

- L1 (usuario): "Que sigue?"
- L2 (usuario, elección): "Admin núcleo (mapa, cola, panel, cobro)".
- L3 (usuario, preferencia): cada entrega cierra con los mensajes de commit y los comandos `git add`/`git commit` incluidos.
- L4 (equipo, T8): documentación actualizada (README, `docs/features-proyecto-real.md`, `docs/decisiones-maqueta.md`, `docs/guia-lectura-codigo.md`) y T1–T8 marcadas. Evidencia propia: `npx vitest run` → 5 archivos y 62 tests verdes. Evidencia del padre: `npx vite build` OK y 62 tests verdes.
- L5 (evidencia T9): `npx vitest run` → 5 archivos, 62 tests verdes (regresión final tras la documentación); `npx vite build` → OK; `vite preview` en :4173 → index, JS y CSS 200, y el bundle contiene "Cola de pedidos", "Cobrar y liberar mesa" y "Cuenta solicitada". Sin commits (el usuario maneja git).
- L6 (verificación independiente, Risk item 3): el verificador reportó 1 blocker y 2 advisories, todos corregidos:
  - Blocker S2: el panel mostraba como "total acumulado" el total de toda la orden. Se agregó `getDispatchedTotal(orden)` en `src/orders.js` (+ tests) y el panel ahora muestra "Total acumulado de despachados" y, aparte en el cobro, "Total de la cuenta" (D30).
  - Advisory: `prepareOrderItems`/`dispatchOrderItems` trataban un array vacío como "todos". Ahora `undefined` = todos y `[]` = ninguno (+ 2 tests) (D31).
  - Advisory: `.button--primary`, `--sm`, `--block`, `--xs` y `:disabled` estaban en `consumer.css` pero los usaba el admin; se movieron a `global.css`. Las clases preexistentes sin CSS (`.table-picker`, `.home`, `.placeholder`) se dejaron como estaban.
  - Verificación final: `npx vitest run` → 5 archivos, 67 tests verdes; `npx vite build` → OK (^1).
