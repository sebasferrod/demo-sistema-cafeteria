# Maqueta del cliente consumidor

Feature: maqueta del cliente consumidor — menú por mesa desde `data/productos.json`, cola de pedido (carrito), envío de pedidos a la orden de la mesa, edición de pendientes, pedido de cuenta y pago simulado.
Estado: en progreso. Git: lo maneja el usuario (no commiteo sin pedido explícito).

## Specs

- S1. Menú y pedido por mesa: "El cliente web para pedir productos comestibles, de una cafeteria, segun la mesa que uno se ubique. Cada mesa tendria un QR que dirigiria a una web. En la misma se veria el menu y se irian eligiendo los productos y al darle a pedir se irian encolando. Al darle enviar se solicitarian." (anteproyecto.md)
- S2. Pedir la cuenta: "Cuando se quiera pedir la cuenta abria que hacer click en pedir cuenta y el moso cobraria el servicio con todo lo consumido." (anteproyecto.md)
- S3. Edición hasta comenzar la preparación: "El cliente puede editar el pedido en la orden hasta que comience la preparacion, en ese momento ese pedido ya no puede cambiarse. De hecho ciertos productos regiria esto, como son las bebidas preparadas, los comestibles preparados en el momento. Esto no aplicaria a bebidas envasadas, comidas almacenables (porciones de torta, medialunas, facturas)." (anteproyecto.md)
- S4. Pago simulado y cierre: "tambien habria una pasarela de pago con mercado pago para que el consumidor pueda pagar automaticamente desde su celular. Una vez efectuado el pago se cierra la orden." (anteproyecto.md) — en la maqueta el pago es simulado (D14 de decisiones-maqueta).
- S5. Catálogo hardcodeado: "Tambien ya habran hardcodeados en un archivo json los distintos productos que se ofertaran." (anteproyecto.md)
- S6. Persistencia local del visitante (base ya implementada en `src/store.js`).

## Tasks

- [x] T1 — Modelo de órdenes puro (`src/orders.js`): estados de pedido/orden, editabilidad, totales. Tests en `src/orders.test.js`.
- [x] T2 — Acciones del store para órdenes (`sendOrder`, `updateOrderItemQuantity`, `removeOrderItem`, `requestBill`, `payOrder`) + tests en `src/store.test.js`.
- [x] T3 — Utilidad de formato de precios (`src/lib/format.js`) + test.
- [x] T4 — Página consumidor: mesa desde `?mesa=N` y selector de mesa (`src/pages/ConsumerMockup.jsx`, `src/components/consumer/TablePicker.jsx`).
- [x] T5 — Catálogo con categorías y carrito local (`src/components/consumer/Catalog.jsx`, `src/components/consumer/Cart.jsx`).
- [x] T6 — Vista de la orden de la mesa: estados, edición de pendientes, totales, pedir cuenta (`src/components/consumer/OrderSummary.jsx`).
- [x] T7 — Pago simulado de Mercado Pago y cierre de la orden (`src/components/consumer/PaymentSimulation.jsx`).
- [x] T8 — Estilos del consumidor (`styles/consumer.css`).
- [x] T9 — Documentación: README, `docs/features-proyecto-real.md`, `docs/decisiones-maqueta.md`, `docs/guia-lectura-codigo.md`.
- [x] T10 — Verificación: tests, build y preview.

## Log

- L1 (usuario): "Bien, ya esta subido y andando. Que es lo que sigue?"
- L2 (usuario, elección): "Cliente consumidor (recomendado)".
- L3 (evidencia): `npx vitest run` → 4 archivos, 40 tests verdes; `npx vite build` → OK (42 módulos, dist generado).
- L4 (evidencia T10): `vite preview` en :4173 → index, JS y CSS respondieron 200; el bundle contiene "Enviar pedido" y "Mercado Pago". Regresión final tras la documentación: 40/40 tests y build OK. Sin commits (el usuario maneja git).
