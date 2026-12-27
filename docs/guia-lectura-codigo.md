# Guía didáctica de lectura del código

Documento vivo. Explica **cómo leer** el código de la maqueta, en qué orden, y qué conceptos hay que entender en cada archivo. Se actualiza con cada entrega: cuando se agregue una página o un módulo nuevo, se suma un capítulo.

> Idea general: la maqueta es una aplicación **React** que se construye con **Vite**. Las reglas de negocio puras viven en `src/orders.js`, todo el estado del local vive en un solo módulo (`src/store.js`), las páginas leen de ahí y los estilos están en `styles/global.css` y `styles/consumer.css`.

## Cómo está armado el sitio (mapa mental)

```text
index.html
  └─ <div id="root">  +  <script src="/src/main.jsx">
       └─ main.jsx   monta React y envuelve todo con <HashRouter>
            └─ App.jsx   decide qué página mostrar según la URL
                 └─ Layout   menú superior + <Outlet /> + pie
                      └─ página activa
                           ├─ Home
                           ├─ ConsumerMockup ─┬─ TablePicker      (sin ?mesa en la URL)
                           │                  └─ ConsumerApp      (con ?mesa=N)
                           │                       ├─ Catalog
                           │                       ├─ Cart
                           │                       ├─ OrderSummary
                           │                       └─ PaymentSimulation (modal)
                           ├─ AdminMockup ───────── todavía usan PlaceholderPage
                           └─ NotFound
```

Datos y estado:

```text
data/productos.json ──► src/orders.js (reglas puras y catálogo)
                              │
                              ▼
data/salon.json ─────► src/store.js (acciones + persistencia) ──► useStore() ──► componentes
                              │
                              ├── localStorage
                              └── evento storage (sincroniza otra pestaña)
```

## Conceptos que vas a encontrar

| Concepto | Dónde aparece | En una frase |
| --- | --- | --- |
| **Componente** | Todo archivo `.jsx` | Función que devuelve la interfaz (JSX) de un pedazo de pantalla. |
| **Props** | `PlaceholderPage`, `Catalog`, `OrderSummary` | Datos que un componente recibe de su padre, como parámetros. |
| **Estado** | `store.js`, `useStore`, `ConsumerApp` | Datos que cambian con el tiempo y hacen re-renderizar lo que los lee. |
| **Hook** | `useStore`, `useState`, `useMemo` | Función que empieza con `use` y conecta un componente con el ciclo de vida de React. |
| **Router** | `main.jsx`, `App.jsx`, `ConsumerMockup` | Relaciona una URL (o un query param) con el componente que se dibuja. |
| **Módulo ES** | Todos los `import` / `export` | Cada archivo exporta cosas y otros las importan. Vite los empaqueta en el build. |
| **localStorage** | `store.js` | Almacén de pares clave/valor del navegador; sobrevive al cierre de la pestaña. |
| **JSON** | `data/*.json` | Formato de texto para datos; `import` lo convierte en objeto JavaScript en tiempo de build. |
| **Lógica pura vs efectos** | `orders.js` vs `store.js`, componentes | Las funciones puras reciben datos y devuelven datos nuevos sin tocar localStorage ni React; los efectos (persistir, notificar, cambiar estado) viven en el store y en los componentes. |
| **Estado derivado** | `getOrderState`, `isPedidoEditable` | En vez de guardar un estado que pueda desincronizarse, se calcula a partir de los pedidos y las banderas de la orden cada vez que se necesita. |
| **Snapshot** | `buildPedidos` | Copia de los datos del producto (nombre, precio unitario, `requierePreparacion`) tomada al enviar el pedido, para que un cambio posterior del catálogo no altere la cuenta. |

## Recorrido de lectura, en orden

### 1. `index.html` — la página vacía

Es lo primero que carga el navegador. No tiene interfaz: solo un `<div id="root">` (el punto de montaje) y un `<script type="module" src="/src/main.jsx">` que arranca la app.

**Para mirar:** el `<link rel="icon">` apunta a `./favicon.svg` con ruta relativa; el resto del trabajo lo hace Vite.

### 2. `src/main.jsx` — el punto de entrada

```jsx
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
```

- `createRoot(...).render(...)` es la API de React 18+ para montar la app.
- `<StrictMode>` ejecuta los componentes dos veces en desarrollo para detectar efectos mal escritos; en producción no hace nada.
- `<HashRouter>` es el router elegido porque la ruta va en el hash de la URL (`/#/consumidor`). GitHub Pages no sabe redirigir rutas de una SPA al recargar; el hash nunca llega al servidor.
- El `import '../styles/global.css'` es cómo Vite permite importar CSS desde JavaScript.

### 3. `src/App.jsx` — las rutas

Es una lista declarativa de rutas. La ruta padre `<Route element={<Layout />}>` no tiene `path`: envuelve a las hijas y se dibuja siempre. Las hijas (`"/"`, `"/consumidor"`, `"/administrador"`, `"*"`) son lo que cambia.

**Para mirar:** `path="*"` es la página 404. Si agregás una maqueta nueva, va una línea acá y otra en `TopMenu.jsx`.

### 4. `src/components/Layout.jsx` y `TopMenu.jsx` — el marco

- `Layout` dibuja tres franjas y en el medio `<Outlet />`: el lugar donde el router coloca la página activa.
- `TopMenu` tiene los enlaces. Usa `<NavLink>` en vez de `<Link>` porque `NavLink` agrega la clase `nav-link--active` cuando la ruta coincide; por eso el botón activo se pinta oscuro (ver `global.css`).
- **Props:** `NAV_LINKS` es una constante local; si se agrega un enlace, se edita ahí.

### 5. `styles/global.css` y `styles/consumer.css` — los estilos

`global.css` se lee de arriba abajo en el mismo orden en que está comentado:

1. `:root` con **variables de diseño** (`--color-tinta`, `--radio`, etc.). Cambiar un color en un solo lugar cambia toda la paleta.
2. Reset mínimo.
3. Estructura general (`.app-shell`, `.app-main`, `.app-footer`).
4. Menú superior (`.top-menu*`, `.nav-link*`).
5. Portada (`.hero`, `.cards`, `.card`, `.panel`).
6. Páginas placeholder.
7. Un `@media (max-width: 640px)` para pantallas chicas.

`consumer.css` es el estilo propio de la maqueta del consumidor y lo importa `src/pages/ConsumerMockup.jsx`. Ahí están las clases de la cabecera, el menú en tarjetas, el carrito, la cuenta, los grupos de pedidos, el modal de pago y las etiquetas de estado.

**Para mirar:** los colores de estado de mesa ya están definidos como variables (`--color-mesa-libre`, `--color-mesa-pendiente`, `--color-mesa-preparacion`, `--color-mesa-despachada`). Los va a usar el mapa de mesas del administrador.

### 6. `data/productos.json` y `data/salon.json` — los datos

- `productos.json` tiene `categorias` y `productos`. Cada producto tiene: `id`, `nombre`, `categoria`, `precio`, `descripcion`, `emoji`, `requierePreparacion` y `disponible`.
  - `requierePreparacion: true` marca los elaborados en el momento: una vez que empiezan a prepararse, el pedido ya no se puede editar (regla del anteproyecto).
  - `requierePreparacion: false` marca bebidas envasadas y comidas almacenables (porciones de torta, medialunas, facturas): no pasan por preparación y se pueden editar hasta que se despachan.
- `salon.json` tiene el nombre del local, la lista de `mozos` y la lista de `mesas` (número, sillas y posición `fila`/`columna` para el futuro mapa). Cada mesa tiene `id` (`mesa-1`, `mesa-2`, ...) además de su número.

**Para mirar:** el precio es un número entero en pesos (`ARS`), sin centavos. Cuando se muestran totales, se formatean con `formatPrice` de `src/lib/format.js`.

### 7. `src/orders.js` — las reglas puras de las órdenes

Este archivo contiene la lógica de negocio de las órdenes **sin efectos**: no toca `localStorage`, no usa React y no guarda nada. Recibe datos y devuelve datos nuevos. Por eso se entiende y se testea fácil.

Vocabulario que usa:

- **Orden**: la cuenta de una mesa (una por mesa mientras está abierta).
- **Pedido**: cada línea dentro de la orden (un producto con su cantidad). El grupo que el cliente envía se descompone en pedidos individuales para poder prepararlos o despacharlos de a uno.

Qué exporta:

1. **Constantes de estado.**
   - Pedido: `PEDIDO_PENDIENTE = 'pendiente'`, `PEDIDO_EN_PREPARACION = 'en_preparacion'`, `PEDIDO_DESPACHADO = 'despachado'`.
   - Orden: `ORDEN_PENDIENTE`, `ORDEN_EN_PREPARACION`, `ORDEN_DESPACHADA`, `ORDEN_CUENTA_SOLICITADA`, `ORDEN_CERRADA`.

2. **Lectura del catálogo.** `getCategorias()`, `getProductos()` y `getProducto(productoId)` leen directamente de `data/productos.json`. Si el producto no existe, `getProducto` devuelve `undefined`.

3. **`buildPedidos({ ordenId, cartItems, ahora, secuenciaInicial = 0 })`** — convierte los ítems del carrito (`[{ productoId, cantidad }]`) en pedidos listos para guardar:
   - valida que el producto exista y que la cantidad sea un entero mayor o igual a 1 (si no, lanza un error);
   - arma el id legible `orden-N-pM` usando la secuencia (por eso `secuenciaInicial` evita choques con pedidos anteriores aunque se hayan borrado);
   - **copia del producto** `nombre`, `precioUnitario` y `requierePreparacion` (snapshot), más `productoId`, `cantidad`, `estado: 'pendiente'` y `agregadoEn`;
   - devuelve `{ pedidos, secuenciaPedidos }`.

4. **`getOrderTotal(orden)`** — suma `precioUnitario × cantidad` de todos los pedidos. Una orden sin pedidos da 0.

5. **`getOrderState(orden)`** — el estado de la orden **se deriva** de sus pedidos y banderas, no se guarda. El orden de las comprobaciones es la prioridad:
   `cerrada > cuenta_solicitada > pendiente > en_preparacion > despachada`.
   Si hay al menos un pedido pendiente, la orden está pendiente; si no hay pendientes pero hay alguno en preparación, está en preparación; si todos se despacharon, está despachada.

6. **Editabilidad.**
   - `isOrderEditable(orden)` es verdadero solo si la orden no está cerrada (`cerradaEn`) y no tiene la cuenta pedida (`cuentaSolicitada`).
   - `isPedidoEditable(orden, pedido)` es verdadero solo si la orden es editable y el pedido sigue `pendiente`. Cuando el pedido pasa a `en_preparacion` queda bloqueado (regla del anteproyecto).

7. **`getActiveOrderForTable(ordenes, mesaId)`** — busca la orden abierta de una mesa (misma `mesaId` y sin `cerradaEn`) o devuelve `null`. Es la función que usan tanto la página consumidor como el selector de mesa para saber si una mesa está ocupada.

**Para mirar:** este archivo es el ejemplo más claro de "lógica pura": todas sus funciones se pueden probar con datos inventados, sin navegador ni store. El estado que devuelven es siempre un objeto nuevo (nunca mutan el recibido).

### 8. `src/store.js` — el corazón de la maqueta

Este es el archivo más importante para entender cómo funcionan los datos. Importa las reglas de `orders.js`, el salón de `salon.json` y usa React para el hook. Se lee en este orden:

1. **Constantes de persistencia.**
   `STORAGE_KEY = 'sistema-cafeteria-demo:v1'` es la clave de localStorage. `STATE_VERSION = 1` es la versión del formato. Si mirás en DevTools → Application → Local Storage, vas a ver esa clave.

2. **`createInitialState()`** — arma el estado con el que arranca la maqueta: copia las mesas y mozos de `salon.json`, deja `ordenes: []` y `proximoNumeroOrden: 1`.
   ¿Por qué copia con `{ ...mesa }`? Porque el JSON importado es de solo lectura para React; si se modificara directo se producirían bugs difíciles de rastrear.

3. **`getStorage()`** — devuelve `localStorage` si existe y `null` si no (tests, SSR). Todo el módulo tolera el `null`: sin storage, la app funciona en memoria.

4. **`loadState()`** — lee, hace `JSON.parse` y valida:
   - si no hay nada → estado inicial;
   - si el JSON es corrupto → estado inicial (el `try/catch`);
   - si la versión no coincide → estado inicial;
   - si todo está bien → mezcla el estado guardado con el inicial para completar claves nuevas.

5. **`persist(state)`** — `JSON.stringify` y `setItem`, dentro de `try/catch` para no romper la app si el navegador rechaza el guardado.

6. **Estado en memoria + suscriptores.**
   `let state = loadState()` guarda el estado actual al cargar el módulo (una sola vez por pestaña). `const listeners = new Set()` guarda las funciones a avisar. El `Set` evita suscriptores duplicados.

7. **`getState()` y `setState(updater)`** — `getState()` devuelve la foto actual; `setState` es la única forma de cambiarla:
   - acepta una función `(actual) => nuevo` o un objeto;
   - si el resultado es **la misma referencia** que el estado actual, no hace nada (para no re-renderizar de más);
   - guarda en localStorage y ejecuta todos los listeners.

   La convención es devolver **objetos nuevos** (`{ ...prev, campo: valor }`), nunca mutar: React compara por referencia para decidir si re-renderiza.

8. **`subscribe(listener)`** — agrega la función al `Set` y devuelve otra función para quitarla. React la usa cuando el componente se desmonta.

9. **`resetState()`** — borra la clave de localStorage, vuelve a `createInitialState()` y notifica. Es lo que llama el botón de la portada.

10. **`useStore(selector)`** — conecta el store con React mediante `useSyncExternalStore`. Ese hook es la forma que tiene React de leer un estado que **vive fuera de React**; le pasás cómo suscribirse y cómo obtener la foto actual. `useStore()` sin selector devuelve el estado completo; con selector, como `useStore((s) => s.ordenes.length)`, devuelve solo esa parte. Cuidado con el selector: si devuelve un objeto nuevo en cada llamada, React entra en un bucle de render.

11. **Evento `storage`** — al final del archivo. Si otra pestaña guarda, se relee el estado y se notifica. Es lo que permite demostrar consumidor y administrador en dos pestañas a la vez.

**Flujo completo de un cambio de estado:**

```text
Botón en un componente
   └─ llama a setState(updater)  (o a una acción como sendOrder)
        ├─ calcula el estado nuevo
        ├─ lo guarda en localStorage
        └─ notify() ──► cada listener
              └─ React re-renderiza los componentes que usan useStore()
```

### 9. Las acciones de órdenes en `src/store.js` — efectos sobre las reglas puras

Al final de `store.js` hay una sección separada con las únicas funciones que modifican órdenes. Las reglas viven en `orders.js`; acá solo se aplican sobre el estado con `setState` y se persiste. Todas devuelven estado nuevo y, si no hay nada que cambiar, devuelven `prev` (misma referencia) para no guardar ni notificar.

1. **`sendOrder(mesaId, cartItems)`** — envía al local los productos del carrito de una mesa. Devuelve `true` si aplicó el envío y `false` si lo ignoró.
   - Si el carrito está vacío o la mesa no existe, ignora.
   - Si la mesa ya tiene una orden abierta, agrega los nuevos pedidos a esa misma orden (usando `secuenciaPedidos` como `secuenciaInicial`) y actualiza la secuencia.
   - Si la orden abierta ya tiene la cuenta pedida, no deja agregar más pedidos.
   - Si la mesa no tiene orden abierta, crea una nueva con `id: orden-N`, `numero: N`, `mesaId`, pedidos, `creadaEn`, `cuentaSolicitada: false`, `cuentaSolicitadaEn: null`, `cerradaEn: null` y `secuenciaPedidos`, y avanza `proximoNumeroOrden`.

2. **`updateOrderItemQuantity(orderId, itemId, cantidad)`** — cambia la cantidad de un pedido. Ignora cantidades inválidas (no enteras o menores a 1), órdenes o pedidos inexistentes, pedidos no editables según `isPedidoEditable`, y cambios que dejan la misma cantidad.

3. **`removeOrderItem(orderId, itemId)`** — quita un pedido solo si es editable. Si era el último pedido de la orden, elimina la orden completa y la mesa queda libre; si quedan otros, reemplaza la lista de pedidos.

4. **`requestBill(orderId)`** — marca `cuentaSolicitada: true` y guarda `cuentaSolicitadaEn`. Ignora órdenes inexistentes, ya cerradas, con la cuenta ya pedida o sin pedidos. A partir de acá la orden queda bloqueada para edición y el carrito del consumidor se deshabilita.

5. **`payOrder(orderId)`** — cierra la orden después del pago simulado: marca `cuentaSolicitada: true` (si no lo estaba, también completa `cuentaSolicitadaEn`) y guarda `cerradaEn`. Ignora órdenes inexistentes o ya cerradas. Las órdenes cerradas quedan como historial y ya no cuentan como orden activa, así que la mesa se libera y un nuevo envío crea la orden siguiente.

**Para mirar:** fijate que las acciones casi no contienen reglas de negocio: preguntan a `orders.js` (`buildPedidos`, `getActiveOrderForTable`, `isPedidoEditable`) y se ocupan solo de actualizar el estado de forma inmutable y persistir.

### 10. `src/lib/format.js` — mostrar precios

- Crea **una sola vez** un `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })`. Crear formateadores es caro; reutilizarlo es la recomendación.
- `formatPrice(value)` devuelve el texto formateado, por ejemplo `1800` → `"$ 1.800"` (con un espacio no separable antes del número; el test lo normaliza con `\u00a0`).
- Se usa en `Catalog`, `Cart`, `OrderSummary`, `PaymentSimulation` y en el banner de pago de `ConsumerApp`.

**Para mirar:** si mañana se cambia de moneda o se quieren centavos, se toca solo este archivo.

### 11. Los tests de lógica: `orders.test.js`, `store.test.js` y `format.test.js`

Todos corren en Node con Vitest, sin navegador:

- `orders.test.js` prueba el catálogo, `buildPedidos` (snapshot de datos, continuación de la secuencia de ids, producto desconocido), `getOrderTotal`, la prioridad de `getOrderState`, la editabilidad según estado de pedido y banderas de la orden, y `getActiveOrderForTable` (ignora cerradas y de otras mesas).
- `store.test.js` prueba la base del store y además las acciones de órdenes: crear la orden, sumar pedidos a la misma orden, carrito vacío, bloqueo con cuenta pedida, editar/quitar pendientes, ignorar pedidos en preparación, borrar la orden al quitar el último pedido, pedir cuenta y pago con cierre y nueva orden en la misma mesa.
- `format.test.js` verifica el formato de pesos con separador de miles y sin centavos.
- Comparten el patrón de `createMemoryStorage()` (un `localStorage` falso en un `Map`) y `vi.stubGlobal('localStorage', ...)`.

### 12. `src/pages/Home.jsx` — la portada

Ejemplo completo de componente que usa el store:

- `const state = useStore()` lee todo el estado; cuando cambie, la portada se vuelve a dibujar.
- `import productosData from '../../data/productos.json'` importa el JSON (Vite lo convierte a objeto).
- `MOCKUPS.map(...)` recorre un array de configuración y devuelve una tarjeta por cada maqueta; cada `key` es obligatoria para que React identifique los elementos de una lista.
- `handleReset()` pide confirmación con `window.confirm` y llama a `resetState()`.
- El panel de estado muestra mesas, mozos, productos y cantidad de órdenes registradas.

**Para mirar:** el `<Link to="/consumidor">` no recarga la página; el router cambia la ruta en el navegador.

### 13. `src/pages/ConsumerMockup.jsx` y `src/components/consumer/TablePicker.jsx` — entrar por la mesa

`ConsumerMockup` es la página que en el local real se abriría al escanear el QR de la mesa. En la maqueta la mesa se elige por URL:

1. Con `useSearchParams()` lee `searchParams.get('mesa')`.
2. Busca la mesa en `state.mesas` comparando `String(item.numero) === String(mesaParam)` o `item.id === mesaParam`. Así funcionan tanto `/#/consumidor?mesa=3` como `/#/consumidor?mesa=mesa-3`.
3. **Si no encuentra mesa** (no hay parámetro o es inválido), arma una lista de mesas con `ocupada: Boolean(getActiveOrderForTable(state.ordenes, item.id))` y muestra `<TablePicker />`. Al elegir una mesa, `setSearchParams({ mesa: String(elegida.numero) })` actualiza la URL. `TablePicker` dibuja las mesas del salón y marca con "Cuenta abierta" las que tienen una orden activa.
4. **Si hay mesa**, renderiza `<ConsumerApp key={mesa.id} mesa={mesa} onChangeTable={() => setSearchParams({})} />`. La prop `key` hace que React desmonte y monte un `ConsumerApp` nuevo al cambiar de mesa: así el carrito local arranca vacío y no se mezclan mesas. El botón "Cambiar de mesa" vuelve al selector.

**Para mirar:** `ConsumerMockup` importa `../../styles/consumer.css`, resuelve la mesa y delega el resto; no guarda carrito ni maneja órdenes directamente.

### 14. `src/components/consumer/ConsumerApp.jsx` — el orquestador del consumidor

Es el componente que une la mesa con todos los demás. Distingue dos tipos de estado:

- **Persistido (store):** `const state = useStore()` lee las órdenes; `getActiveOrderForTable(state.ordenes, mesa.id)` obtiene la orden abierta de la mesa (o `null`). `cuentaPedida` se deriva de esa orden.
- **Local (se pierde al cambiar de mesa o recargar):** `cart` es un objeto `{ [productoId]: cantidad }`, `paymentOpen` indica si el modal de pago está abierto y `ultimaOrdenPagada` guarda el número y total para mostrar el banner de confirmación.

Qué hace:

1. Pide `getCategorias()` y `getProductos()` a `orders.js`.
2. Convierte `cart` a una lista `[{ producto, cantidad }]` con `useMemo` (solo se recalcula si cambia el carrito) y calcula el total del carrito.
3. `addToCart` y `removeFromCart` devuelven objetos nuevos; al llegar a cantidad 0 sacan la clave del objeto.
4. `handleSend()` mapea el carrito a `[{ productoId, cantidad }]` y llama a `sendOrder(mesa.id, ...)`. Si el store lo aplicó (`true`), vacía el carrito local.
5. `handlePay()` calcula el total con `getOrderTotal(orden)`, llama a `payOrder(orden.id)`, cierra el modal, guarda `ultimaOrdenPagada` y vacía el carrito.

Qué dibuja: cabecera con número de mesa, sillas y estado de la cuenta (o "mesa libre"); el botón "Cambiar de mesa"; el banner de pago acreditado si corresponde; `<OrderSummary />` solo si hay orden abierta; `<Catalog />` y `<Cart />` en dos columnas; `<PaymentSimulation />` cuando `paymentOpen` y hay orden; y el enlace para volver a la portada.

**Para mirar:** los componentes hijos no llaman al store: reciben datos por props y avisan con callbacks (`onAdd`, `onSend`, `onRequestBill`, `onPay`, etc.). Eso los hace fáciles de leer y reutilizar.

### 15. `src/components/consumer/Catalog.jsx` y `Cart.jsx` — el menú y la cola local

**`Catalog.jsx`** muestra el menú:

- Recibe `categorias`, `productos`, `cart`, `onAdd`, `onRemove` y `disabled`.
- Su único estado local es `categoriaActiva`, que arranca en `'todas'` (la pestaña "Todas"); las pestañas se generan con `categorias.map` y filtran la lista.
- Cada producto se muestra en una tarjeta con emoji, nombre, descripción, precio formateado y controles de cantidad (`−` / `+`) o el botón "Agregar".
- Si `disabled` es verdadero (la cuenta ya fue pedida) muestra el aviso "La cuenta ya está pedida..." y deshabilita los botones.

**`Cart.jsx`** muestra lo elegido antes de enviar:

- Recibe `items`, `total`, `onAdd`, `onRemove`, `onSend` y `disabled`.
- Si está vacío muestra "Todavía no elegiste productos."; si no, lista cada producto con su subtotal y controles de cantidad, más el total.
- El botón "Enviar pedido" se deshabilita si el carrito está vacío o la cuenta ya fue pedida, y dispara `onSend` (que en `ConsumerApp` llama a `sendOrder`).

**Para mirar:** ninguno de los dos modifica el store; todo lo que muestran viene por props y todo cambio se pide por callbacks.

### 16. `src/components/consumer/OrderSummary.jsx` — la cuenta de la mesa

Es la vista de la orden ya enviada. Se apoya en `orders.js`:

- `estado = getOrderState(orden)` y `total = getOrderTotal(orden)` se calculan en cada render.
- `GRUPOS` define los tres grupos de pedidos (`pendiente`, `en_preparacion`, `despachado`) con su título y una nota explicativa. Por cada grupo filtra `orden.pedidos` y no dibuja los vacíos.
- Por cada pedido calcula `editable = isPedidoEditable(orden, pedido)`. Si es editable muestra los botones `−` / `+` (el `−` se deshabilita en cantidad 1) y el botón "Quitar"; llama a `onChangeQuantity(pedido.id, cantidad)` y `onRemoveItem(pedido.id)`. Si no es editable, solo muestra "cantidad × nombre", precio unitario y subtotal.
- La cabecera dice "Cuenta N° N" y una etiqueta con el texto legible de `ESTADO_LABELS`.
- Al pie muestra el total acumulado. Si `cuentaSolicitada` es verdadera avisa "Pediste la cuenta..."; si no, muestra el botón "Pedir la cuenta" (`onRequestBill`). Siempre ofrece el botón "Pagar con Mercado Pago (simulado)" (`onPay`).

**Para mirar:** el componente no decide quién es editable: delega en `isPedidoEditable`. Si cambia la regla del anteproyecto, se cambia en `orders.js` y la interfaz se adapta sola.

### 17. `src/components/consumer/PaymentSimulation.jsx` — el pago simulado

- Recibe `orden`, `onConfirm` y `onCancel`; calcula el total con `getOrderTotal(orden)`.
- Dibuja un fondo oscuro (`modal-backdrop`) que cierra al hacer click fuera y una caja `role="dialog"` con `aria-modal`, que detiene la propagación del click para que no se cierre al tocar adentro.
- Muestra el detalle de los pedidos y el total, y dos botones: "Confirmar pago simulado" y "Cancelar".
- No llama al store: `onConfirm` es `handlePay` de `ConsumerApp`, que ejecuta `payOrder` y cierra el modal.

**Para mirar:** es el ejemplo más claro de simulación de la maqueta: en el proyecto real este paso redirige a la pasarela; acá solo confirma y cierra la orden.

### 18. `src/pages/ConsumerMockup.test.jsx` — smoke tests de la interfaz

Son **smoke tests**, no end-to-end: no hay navegador, no se hacen clicks y no se espera asincronía. Se usa `renderToStaticMarkup` de `react-dom/server`, que convierte el árbol de React en HTML y se verifica que contenga los textos esperados.

Cómo funcionan:

- `render(initialEntry)` envuelve `ConsumerMockup` en `<MemoryRouter initialEntries={[initialEntry]}>`, un router de prueba que no usa la URL real.
- `beforeEach` instala un `localStorage` falso en memoria y llama a `resetState()`, así cada test arranca limpio.
- Los casos preparan el estado llamando a las acciones reales (`sendOrder`, `requestBill`) y luego renderizan la ruta:
  1. sin `?mesa` muestra el selector ("¿En qué mesa estás?", "Mesa 3");
  2. con `?mesa=2` muestra el menú, el carrito vacío y la cabecera de la mesa;
  3. con una orden abierta muestra "Cuenta N° 1", "Pendientes", "2 × Café chico", "Pedir la cuenta" y el pago simulado;
  4. con la cuenta pedida avisa "Cuenta solicitada", "La cuenta ya está pedida" y "Pediste la cuenta".
- Actúan como red de seguridad de que las pantallas montan con los datos correctos; por eso se llaman smoke tests y no reemplazan a los tests de lógica.

**Para mirar:** como el render es estático, no sirve para probar interacciones (agregar al carrito, abrir el modal); para eso haría falta un entorno con DOM o tests end-to-end, que la maqueta decidió no sumar (D21 de `decisiones-maqueta.md`).

### 19. `PlaceholderPage.jsx`, `AdminMockup.jsx` y `NotFound.jsx`

`PlaceholderPage` es una plantilla que recibe **props** (`icon`, `title`, `intro`, `features`). `AdminMockup` todavía solo define la lista de funciones previstas (`FEATURES`) y se la pasa. Además muestra un resumen del salón leído del store (incluida la cantidad de órdenes registradas), para comprobar que la base compartida está conectada.

`ConsumerMockup` ya no usa `PlaceholderPage`: ahora es una página real. `NotFound` es la página del `path="*"`.

## Flujo completo de un pedido

Este es el recorrido que pide el anteproyecto, con la función o el archivo que interviene en cada paso:

```text
Elegir mesa (?mesa=N o TablePicker)
   └─ ConsumerMockup resuelve la mesa y monta ConsumerApp
        └─ Catalog agrega productos al carrito local (ConsumerApp.cart)
             └─ Cart muestra el total y dispara "Enviar pedido"
                  └─ sendOrder(mesaId, cartItems) en store.js
                       └─ buildPedidos(...) copia los datos del catálogo (snapshot)
                            └─ orden + pedidos pendientes en state y localStorage
                                 └─ OrderSummary muestra la cuenta y permite editar pendientes
                                      └─ updateOrderItemQuantity / removeOrderItem
                                           └─ "Pedir la cuenta" → requestBill
                                                └─ "Pagar con Mercado Pago (simulado)"
                                                     └─ PaymentSimulation → handlePay → payOrder
                                                          └─ orden cerrada (cerradaEn) y mesa libre
```

1. **Elegir mesa.** `ConsumerMockup` lee `?mesa=N`; si no hay, `TablePicker` permite elegir una mesa del salón. La mesa ya ocupada aparece con "Cuenta abierta" gracias a `getActiveOrderForTable`.
2. **Elegir productos.** `Catalog` llama a `onAdd` / `onRemove`, que actualizan el objeto `cart` local de `ConsumerApp`. Todavía no toca el store.
3. **Carrito.** `Cart` muestra los productos y el total del carrito; "Enviar pedido" ejecuta `handleSend`.
4. **Enviar (`sendOrder`).** Si la mesa no tiene orden abierta, se crea `orden-N` (con `numero` y `proximoNumeroOrden`); si ya tiene, los nuevos pedidos se agregan a esa misma orden con ids `orden-N-pM` que continúan la secuencia. `buildPedidos` guarda el **snapshot** de nombre, precio unitario y `requierePreparacion`, y todos los pedidos nacen `pendiente`.
5. **Orden en el store.** `setState` guarda en `localStorage` y notifica; `useStore` hace que la interfaz se vuelva a dibujar con la orden nueva.
6. **Ver y editar pendientes.** `OrderSummary` muestra la cuenta separada en pendientes, en preparación y despachados. Los pendientes de una orden abierta son editables: `updateOrderItemQuantity` cambia cantidades y `removeOrderItem` quita un pedido; si se quita el último, la orden se elimina y la mesa se libera. Cuando un pedido pasa a `en_preparacion` (por ejemplo, cuando el administrador lo manda a preparar), `isPedidoEditable` devuelve `false` y la interfaz ya no ofrece controles; los productos con `requierePreparacion: false` pueden saltar de pendiente a despachado sin pasar por preparación, así que se editan hasta ese momento.
7. **Pedir la cuenta.** `requestBill` marca `cuentaSolicitada`; el estado derivado de la orden pasa a `cuenta_solicitada`, se bloquean nuevas ediciones y el catálogo/carrito se deshabilitan.
8. **Pagar (simulado).** "Pagar con Mercado Pago (simulado)" abre `PaymentSimulation`. Al confirmar, `handlePay` llama a `payOrder`, que guarda `cerradaEn`; el estado derivado pasa a `cerrada`, la mesa queda libre y se muestra el banner "Pago acreditado (simulado)...". Un nuevo pedido en esa mesa creará una orden con el número siguiente. No hace falta pedir la cuenta antes para pagar.

## Glosario rápido

| Término | Significado en este proyecto |
| --- | --- |
| Estado | Objeto con todos los datos del local (mesas, mozos, órdenes). |
| Store | El módulo `src/store.js` que guarda ese estado y avisa cambios. |
| Suscriptor / listener | Función que se ejecuta cuando el estado cambia. |
| Reference / referencia | En React, dos objetos son "iguales" si son el mismo objeto en memoria. Por eso se copia en lugar de mutar. |
| Seed | Datos con los que arranca la app (`salon.json`, `productos.json`). |
| Bundle | Los archivos finales que genera `npm run build` en `dist/`. |
| SPA | Single Page Application: una sola página HTML que React rellena según la ruta. |
| Orden | La cuenta de una mesa; contiene pedidos y tiene número (`orden-N`). |
| Pedido | Una línea dentro de la orden: producto, cantidad, precio unitario y estado (`orden-N-pM`). |
| Lógica pura | Funciones que solo reciben datos y devuelven datos nuevos, sin localStorage, React ni efectos (`src/orders.js`). |
| Estado derivado | Valor que se calcula a partir de otros datos en vez de guardarse (estado de la orden, editabilidad, mesa ocupada). |
| Snapshot | Copia de los datos del producto tomada al enviar el pedido para que cambios futuros del catálogo no alteren la cuenta. |
| Query param | Parámetro después de `?` en la URL; acá `?mesa=N` representa el QR de la mesa. |
| Modal | Ventana superpuesta que bloquea el resto de la pantalla hasta confirmar o cancelar (`PaymentSimulation`). |
| Smoke test | Test rápido que verifica que una pantalla monta y muestra lo básico; acá con `renderToStaticMarkup`, sin navegador. |

## Ejercicios para practicar

1. Agregá un café al final de `data/productos.json` y abrí la portada: el contador de productos debe subir en uno.
2. Agregá una mesa nueva en `data/salon.json`, tocá "Reiniciar datos de la maqueta" y mirá cómo cambia el número de mesas.
3. Abrí DevTools → Application → Local Storage y observá la clave `sistema-cafeteria-demo:v1` antes y después de reiniciar.
4. Agregá una ruta nueva `/prueba` en `App.jsx` y su enlace en `TopMenu.jsx`.
5. Escribí un test nuevo en `src/store.test.js` que verifique que `setState` con la forma de objeto (no función) también funcione.
6. Abrí `/#/consumidor?mesa=2`, agregá un café y una medialuna, tocá "Enviar pedido" y mirá en localStorage la orden `orden-1` con sus pedidos `orden-1-p1` y `orden-1-p2`.
7. Sin recargar, enviá un segundo pedido con un solo producto a la misma mesa y comprobá que se suma a `orden-1` (no crea `orden-2`) con el id siguiente (`orden-1-p3`).
8. Agregá un test en `src/orders.test.js` que verifique que un pedido de un producto con `requierePreparacion: false` conserva ese dato en el snapshot de `buildPedidos`, y otro en `src/store.test.js` que compruebe que `payOrder` completa `cuentaSolicitada` aunque no se haya pedido la cuenta antes.
9. Recorré el flujo de pago en `/#/consumidor?mesa=2`: pedí la cuenta, abrí el modal, cancelalo y volvé a abrirlo; confirmá el pago y verificá que la mesa quede libre y que el siguiente envío cree `orden-2`.
