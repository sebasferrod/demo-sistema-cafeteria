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
| D22 | El estado de cada mesa se deriva de su orden abierta con `getTableState`; nunca se guarda un estado de mesa. | Sigue el criterio de D11: el color del mapa siempre refleja las órdenes reales y no puede desincronizarse de ellas. |
| D23 | La cola de pedidos son los pedidos `pendiente` de órdenes abiertas (incluye órdenes con cuenta solicitada), ordenados por `agregadoEn` ascendente; el tiempo de espera se recalcula cada segundo con `useNow` y no se persiste. | El anteproyecto pide los más antiguos arriba y el tiempo de espera en vivo; derivar la cola de las órdenes evita duplicar datos y el temporizador solo afecta la vista. |
| D24 | `dispatchOrderItems` permite pasar directo de `pendiente` a `despachado` (productos sin preparación) además de desde `en_preparacion`; las acciones de preparar/despachar aceptan una lista de ids o, si se omite, todos los que correspondan. | Permite vender bebidas envasadas o facturas sin pasarlas por preparación y cubre tanto la acción individual como la grupal del panel. |
| D25 | Se agrega el color ámbar (`--color-mesa-cuenta`) para "cuenta solicitada" / lista para cobro: el anteproyecto nombra ese estado pero solo define cuatro colores. | Sin un color propio, la mesa lista para cobro se confundiría con "despachada" o "libre" en el mapa. |
| D26 | `chargeOrder` exige un mozo del salón y una propina entera ≥ 0, guarda `cobro { mozoId, mozoNombre, propina, total, cobradaEn }` y cierra la orden (libera la mesa); es idempotente (una orden cerrada no se vuelve a cobrar). | Aplica la regla del anteproyecto de declarar mozo y propina al cerrar la cuenta y evita registrar dos cobros sobre la misma orden. |
| D27 | El panel de orden a pantalla completa se abre tanto al clickear una mesa ocupada como al clickear una tarjeta de la cola (un solo panel en lugar de dos overlays); las mesas libres no son clickeables. | Unifica el menú contextual del pedido y el detalle de la mesa en una sola vista, y evita abrir una orden vacía desde una mesa libre. |
| D28 | Los estilos de orden y badges se movieron de `styles/consumer.css` a `styles/orders.css`, y las variantes de botón (`.button--primary`, `--sm`, `--block`, `--xs`, `:disabled`) pasaron a `styles/global.css`, porque ahora las comparten consumidor y administrador. | Evita duplicar estilos entre los dos clientes y deja un solo lugar para los componentes visuales compartidos. |
| D30 | El "total acumulado" del panel del administrador es el de los pedidos **despachados** (`getDispatchedTotal`); el total de toda la cuenta (`getOrderTotal`) se muestra aparte, en el formulario de cobro. | Es la lectura literal del anteproyecto: "el monto total acumulado de los pedidos despachados y los montos individuales de los pendientes y en preparacion". El monto a cobrar debe incluir todo lo consumido. |
| D31 | En `prepareOrderItems` y `dispatchOrderItems`, omitir `pedidoIds` (`undefined`) significa "todos"; un array vacío no hace nada. | Antes un array vacío se interpretaba como "todos", lo que contradecía la documentación de la API y podía sorprender a quien la llamara desde código. |
| D29 | `PlaceholderPage.jsx` se eliminó: ya no quedan páginas placeholder activas. | Las dos maquetas ya son páginas reales; mantener una plantilla sin uso confunde la lectura del código. |

## Simulaciones previstas

Se completará a medida que se implementen los flujos:

- **Pago con Mercado Pago**: ya implementado como modal simulado (`PaymentSimulation`): al confirmar se cierra la orden (`cerradaEn`) y la mesa queda libre. No hay integración real con la pasarela.
- **Multi-local**: en principio un solo local de demo; se verá si conviene un selector de locales simulado.
- **Sincronización offline**: no aplica; el localStorage ya es la única fuente.
- **Extras del administrador** (mesas esclavas, edición del mapa, agregar pedidos desde el mostrador, cancelaciones y descuentos): quedan para un entregable posterior, fuera del núcleo actual.

## Cómo agregar una decisión

Si una entrega toma una decisión técnica que no estaba acá, se agrega una fila con el próximo `D#`, su motivo y se referencia en el commit o en el feature document de la entrega.
