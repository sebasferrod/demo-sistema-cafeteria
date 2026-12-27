# Maqueta del cliente administrador — extras

Feature: extras del cliente administrador: mesas unidas (esclavas), edición del mapa (agregar/editar/eliminar mesas y sillas), agregar pedidos a una orden desde el mostrador, cancelación de pedidos y descuentos en el cobro.
Estado: en progreso. Git: lo maneja el usuario (no commiteo).

## Specs

- S1. Mesas esclavas: "En caso de que se junten mesas, se podran marcar como esclavas de la mesa que inicio la orden y estaran ocupadas aunque no tengan ordenes activas. Cuando finalice la orden se liberan todas." (anteproyecto.md)
- S2. Edición del mapa: "El administrador permite modificar el mapa, cada recuadro que representa la mesa con su cantidad de sillas." (anteproyecto.md)
- S3. Agregar pedidos desde el mostrador: "Desde el cliente administrador, tambien se pueden agregar pedidos a una orden, cosa de permitirle al cliente interactuar con el moso o camarera al modo clasico de la cafeteria." (anteproyecto.md)
- S4. Cancelaciones: "En caso de que el cliente no quiera un pedido se puede cancelar y descontar de la cuenta con los botones especificos." (anteproyecto.md)
- S5. Descuentos: "Tambien puede aplicarse descuentos a discrecion de la casa." (anteproyecto.md)
- S6. Cobro con propina y mozo (ya implementado en el núcleo; se extiende con el descuento): "Cuando se cierra una orden, se puede declarar la propina del moso, cual moso o camarera y el monto especifico del pago que es para este/a." (anteproyecto.md)

## Tasks

- [x] T1 — Reglas puras en `src/orders.js`: pedido cancelado (`PEDIDO_CANCELADO`, `isPedidoCancelable`, estados y totales que lo ignoran), mesas esclavas (`getMasterTableId`, `getSlaveTables`, `getTableState` con mesas) + tests en `src/orders.test.js`.
- [x] T2 — Acciones del store: `cancelOrderItem`, `chargeOrder` con `descuento`, `setSlaveTables`, `addTable`, `updateTable`, `removeTable`, y liberar esclavas al cerrar la orden (`chargeOrder`/`payOrder`) + tests en `src/store.test.js`.
- [x] T3 — Panel de la orden: cancelar pedidos, descuento en el cobro y agregar pedidos (`src/components/admin/AddItemsForm.jsx`, `src/components/admin/OrderPanel.jsx`).
- [x] T4 — Mesas esclavas en la UI: unir/desunir en el panel, click en una esclava abre la orden de la principal, mapa colorea las esclavas según la principal (`src/components/admin/OrderPanel.jsx`, `src/components/admin/TableMap.jsx`, `src/pages/AdminMockup.jsx`).
- [x] T5 — Editor del mapa (`src/components/admin/TableEditor.jsx`): agregar, editar número/sillas y eliminar mesas.
- [x] T6 — Estilos actualizados (`styles/admin.css`, `styles/orders.css`).
- [x] T7 — Smoke tests actualizados (`src/pages/AdminMockup.test.jsx`).
- [x] T8 — Documentación: README, `docs/features-proyecto-real.md`, `docs/decisiones-maqueta.md`, `docs/guia-lectura-codigo.md`, este documento.
- [x] T9 — Verificación: tests, build, preview y mensajes de commit.

## Log

- L1 (usuario): "Continuemos" — a continuación del admin núcleo, se implementan los extras del administrador (S1–S5).
- L2 (evidencia T8): documentación actualizada (README, features, D32–D40, guía y este documento); `npx vitest run` 89 tests verdes al momento de documentar.
- L3 (verificación independiente, Risk item 3): el verificador reportó 6 bugs, todos corregidos:
  1. `dispatchOrderItems` revivía pedidos cancelados → ahora nunca cambia un pedido `cancelado`.
  2. El consumidor trataba una mesa esclava como libre y le creaba orden propia → `sendOrder` y el consumidor resuelven la principal con `getMasterTableId` (D41).
  3. `removeOrderItem` del último pedido no liberaba las esclavas → ahora las libera.
  4. Regresión: `getOrderState` de una orden sin pedidos daba `despachada` → vuelve a `pendiente` (caso borde conservado).
  5. El modal de pago del consumidor listaba pedidos cancelados → ahora los excluye.
  6. Faltaba el CSS de `.charge__note` → agregado en `styles/admin.css`.
  Advisories aplicados: validación de sillas ≤ 20 en `TableEditor` y reversión en pantalla de valores inválidos al perder foco.
- L4 (evidencia T9): `npx vitest run` → 5 archivos, 95 tests verdes; `npx vite build` → OK; `vite preview` sirvió index/JS/CSS con 200 y el bundle contiene "Editar mapa", "Agregar pedidos a la orden", "Mesas unidas", "Descuento (opcional)", "Total a cobrar" y "Cancelados". Sin commits (el usuario maneja git).
- L2 (verificación T8): documentación actualizada (README, features, decisiones D32–D40, guía de lectura) y tareas T1–T8 marcadas. Verificado por el padre: `npx vitest run` → 5 archivos de test, 89 tests verdes (1.65s); build pendiente de verificación final (T9).
