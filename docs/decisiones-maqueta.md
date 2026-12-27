# Decisiones específicas de la maqueta

Documento vivo. Registra lo que es **propio de la maqueta** (no del producto real): atajos, simulaciones y decisiones técnicas tomadas para poder mostrar el sistema desde GitHub Pages.

## Qué es la maqueta y qué no

- **Es**: un sitio estático (HTML + CSS + JS construido con Vite y React) que se puede publicar en GitHub Pages sin servidor, para mostrar los circuitos de consumidor y administrador a potenciales clientes.
- **No es**: el producto real. No hay backend, base de datos, autenticación ni pagos reales. Ver [`features-proyecto-real.md`](features-proyecto-real.md).

## Decisiones

| ID | Decisión | Motivo |
| --- | --- | --- |
| D1 | El estado del local se guarda en `localStorage` bajo la clave `sistema-cafeteria-demo:v1`. | GitHub Pages es estático y no tiene base de datos; el anteproyecto pide usar el almacenamiento local del visitante. La versión en la clave permite cambiar el formato sin romper datos viejos. |
| D2 | Todo el acceso a `localStorage` pasa por `src/store.js`. | Un único lugar que lee, valida, escribe y notifica cambios. Si mañana se cambia el mecanismo de persistencia, se toca solo ese archivo. |
| D3 | Si el JSON guardado está corrupto o tiene otra versión, se descarta y se arranca desde el estado inicial. | La maqueta no puede quedar rota por datos viejos de un visitante. |
| D4 | El catálogo de productos está hardcodeado en `data/productos.json`. | Lo pide el anteproyecto. En el proyecto real el catálogo es editable desde el administrador. |
| D5 | Las fotos de productos se reemplazan por un campo `emoji`. | Evita depender de imágenes externas o archivos pesados en la maqueta; el proyecto real usa fotos. |
| D6 | Las mesas y los mozos están hardcodeados en `data/salon.json` y se copian al estado inicial. | El salón es la configuración de arranque del local. El administrador los podrá editar (el store ya guarda la copia). |
| D7 | Las rutas usan `HashRouter` (`/#/consumidor`, `/#/administrador`). | GitHub Pages no reescribe URLs de una SPA: sin reglas de servidor, una ruta como `/consumidor` da 404 al recargar. El hash no llega al servidor y funciona en cualquier subcarpeta. |
| D8 | `base: './'` en `vite.config.js`. | El build usa rutas relativas y funciona tanto en la raíz del dominio como en `https://usuario.github.io/repo/`, sin tocar el nombre del repo. |
| D9 | No hay login: las dos maquetas se abren desde el menú superior. | La autenticación es una feature del proyecto real. En la maqueta el menú superior es la entrada rápida para la demo. |
| D10 | El store escucha el evento `storage` del navegador. | Permite abrir el cliente consumidor y el administrador en dos pestañas y ver los cambios de la una en la otra: es la forma de demostrar el circuito completo sin servidor. |
| D11 | El estado de cada mesa no se guarda como texto: se derivará de las órdenes. | Evita datos duplicados que se desincronicen (mismo criterio de "sin redundancia" que pide el proyecto real para su base). Las mesas en `salon.json` son solo configuración. |
| D12 | El botón "Reiniciar datos de la maqueta" borra la clave y vuelve al estado inicial. | Comodidad para el vendedor durante la demostración: deja el sitio como recién abierto. |
| D13 | Los tests unitarios cubren la lógica de `store.js` con Vitest en Node, sin navegador. | La lógica de persistencia es la que más conviene tener verificada y no necesita DOM. Los tests de interfaz se agregarán cuando existan flujos. |
| D14 | Mercado Pago, el modo offline, el multi-local y la sincronización con la nube quedan fuera de la maqueta. | Requieren servidor y credenciales; en la maqueta solo se pueden simular con pantallas, y eso se decide en cada entregable. |
| D15 | Una orden (cuenta) activa por mesa, con pedidos internos; el número de orden es el de la cuenta y cada pedido tiene id `orden-N-pM`; enviar de nuevo suma pedidos a la misma orden. | Mantiene una sola cuenta por mesa mientras está abierta, sin mezclar mesas, y permite identificar y editar cada pedido por separado. |
| D16 | Los estados se guardan por pedido (`pendiente → en_preparacion → despachado`) y el estado de la orden se deriva con prioridad `cerrada > cuenta_solicitada > pendiente > en_preparacion > despachada`; no se guarda un estado de orden. | Un estado de orden guardado aparte podría desincronizarse de sus pedidos; derivarlo asegura que siempre refleje la realidad de la cuenta. |
| D17 | Un pedido es editable solo si está `pendiente` y la orden está abierta, sin cuenta pedida ni cerrada; los productos con `requierePreparacion: false` nunca pasan por `en_preparacion`, así que se editan hasta que se despachan; quitar el último pedido elimina la orden y libera la mesa. | Aplica la regla del anteproyecto para productos preparados en el momento, deja editables las bebidas envasadas y comidas almacenables, y mantiene limpio el estado de la mesa. |
| D18 | La mesa se elige por query param `?mesa=N` (equivale al QR de la mesa); sin parámetro se muestra el selector de mesa de la maqueta. | Reproduce la experiencia real de escanear el QR de una mesa y permite recorrer cualquier mesa desde el selector para la demo. |
| D19 | El pago con Mercado Pago es un modal simulado que al confirmar cierra la orden (`cerradaEn`) y libera la mesa; no exige pedir la cuenta antes. | En el proyecto real el pago lo maneja la pasarela; en la maqueta se simula el circuito completo desde el celular sin necesitar servidor ni credenciales. |
| D20 | Al enviar un pedido se copian nombre, precio unitario y `requierePreparacion` del catálogo (snapshot), para que un cambio futuro del catálogo no altere cuentas ya abiertas. | Conserva las condiciones pactadas al momento de pedir y evita que una edición del catálogo modifique cuentas en curso. |
| D21 | Los tests de interfaz son smoke tests con `renderToStaticMarkup` (sin navegador), no end-to-end. | Verifican que las pantallas se armen con los datos y textos esperados sin sumar un navegador de pruebas a una maqueta estática. |

## Simulaciones previstas

Se completará a medida que se implementen los flujos:

- **Pago con Mercado Pago**: ya implementado como modal simulado (`PaymentSimulation`): al confirmar se cierra la orden (`cerradaEn`) y la mesa queda libre. No hay integración real con la pasarela.
- **Multi-local**: en principio un solo local de demo; se verá si conviene un selector de locales simulado.
- **Sincronización offline**: no aplica; el localStorage ya es la única fuente.

## Cómo agregar una decisión

Si una entrega toma una decisión técnica que no estaba acá, se agrega una fila con el próximo `D#`, su motivo y se referencia en el commit o en el feature document de la entrega.
