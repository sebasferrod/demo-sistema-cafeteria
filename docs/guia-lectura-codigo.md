# Guía didáctica de lectura del código

Documento vivo. Explica **cómo leer** el código de la maqueta, en qué orden, y qué conceptos hay que entender en cada archivo. Se actualiza con cada entrega: cuando se agregue una página o un módulo nuevo, se suma un capítulo.

> Idea general: la maqueta es una aplicación **React** que se construye con **Vite**. Las reglas de negocio puras viven en `src/orders.js`, todo el estado del local vive en un solo módulo (`src/store.js`), **los dos clientes (consumidor y administrador) leen y escriben el mismo store**, y los estilos están en `styles/global.css`, `styles/orders.css`, `styles/consumer.css` y `styles/admin.css`.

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
                           ├─ AdminMockup ─┬─ OrdersQueue (cola de pendientes)
                           │                ├─ TableMap (mapa de mesas)
                           │                ├─ OrderPanel (panel a pantalla completa + AddItemsForm)
                           │                └─ TableEditor (editor del mapa, modal)
                           └─ NotFound
```

Datos y estado:

```text
data/productos.json ──► src/orders.js (reglas puras y catálogo)
                              │
                              ▼
data/salon.json ─────► src/store.js (acciones + persistencia) ──► useStore() ──► componentes
                              │                                         ▲
                              │                                         │
                              ├── localStorage          AdminMockup + useNow() (hora en vivo)
                              └── evento storage (sincroniza dos pestañas: consumidor y administrador)
```

## Conceptos que vas a encontrar

| Concepto | Dónde aparece | En una frase |
| --- | --- | --- |
| **Componente** | Todo archivo `.jsx` | Función que devuelve la interfaz (JSX) de un pedazo de pantalla. |
| **Props** | `TableMap`, `OrdersQueue`, `Catalog`, `OrderSummary` | Datos que un componente recibe de su padre, como parámetros. |
| **Estado** | `store.js`, `useStore`, `ConsumerApp` | Datos que cambian con el tiempo y hacen re-renderizar lo que los lee. |
| **Hook** | `useStore`, `useNow`, `useState`, `useMemo`, `useEffect` | Función que empieza con `use` y conecta un componente con el ciclo de vida de React. |
| **Router** | `main.jsx`, `App.jsx`, `ConsumerMockup` | Relaciona una URL (o un query param) con el componente que se dibuja. |
| **Módulo ES** | Todos los `import` / `export` | Cada archivo exporta cosas y otros las importan. Vite los empaqueta en el build. |
| **localStorage** | `store.js` | Almacén de pares clave/valor del navegador; sobrevive al cierre de la pestaña. |
| **JSON** | `data/*.json` | Formato de texto para datos; `import` lo convierte en objeto JavaScript en tiempo de build. |
| **Lógica pura vs efectos** | `orders.js` vs `store.js`, componentes | Las funciones puras reciben datos y devuelven datos nuevos sin tocar localStorage ni React; los efectos (persistir, notificar, cambiar estado) viven en el store y en los componentes. |
| **Estado derivado** | `getOrderState`, `getTableState`, `getPendingQueue`, `isPedidoEditable` | En vez de guardar un estado que pueda desincronizarse, se calcula a partir de los pedidos y las banderas de la orden cada vez que se necesita. |
| **Derivación vs. guardar** | `orders.js` vs. `store.js` | Guardar es persistir un dato en el estado (una orden, un pedido); derivar es calcularlo al vuelo desde lo guardado. Si un dato se puede derivar, no se guarda: así no se desincroniza (p. ej. el estado de una mesa nunca se guarda). |
| **Selector puro** | `getTableState`, `getPendingQueue`, `useStore(selector)` | Función que recibe datos (o el estado) y devuelve una parte derivada sin modificar nada. `getTableState(ordenes, mesaId, mesas)` devuelve el estado de una mesa (si es esclava, el de su principal); `useStore((s) => s.ordenes)` selecciona una parte del store. |
| **Hook con `useEffect` / `setInterval`** | `useNow` | `useEffect` ejecuta código después de renderizar (crear un temporizador) y devuelve una función de limpieza que React llama al desmontar (apagar el temporizador). |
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
- El `import '../styles/global.css'` es cómo Vite permite importar CSS desde JavaScript. También importa `styles/orders.css`, que tienen en común las dos maquetas.

### 3. `src/App.jsx` — las rutas

Es una lista declarativa de rutas. La ruta padre `<Route element={<Layout />}>` no tiene `path`: envuelve a las hijas y se dibuja siempre. Las hijas (`"/"`, `"/consumidor"`, `"/administrador"`, `"*"`) son lo que cambia.

**Para mirar:** `path="*"` es la página 404. Si agregás una maqueta nueva, va una línea acá y otra en `TopMenu.jsx`.

### 4. `src/components/Layout.jsx` y `TopMenu.jsx` — el marco

- `Layout` dibuja tres franjas y en el medio `<Outlet />`: el lugar donde el router coloca la página activa.
- `TopMenu` tiene los enlaces. Usa `<NavLink>` en vez de `<Link>` porque `NavLink` agrega la clase `nav-link--active` cuando la ruta coincide; por eso el botón activo se pinta oscuro (ver `global.css`).
- **Props:** `NAV_LINKS` es una constante local; si se agrega un enlace, se edita ahí.
- También tiene el **botón de tema** (`.theme-toggle`): usa el hook `useTheme()` (ver capítulo 26) para alternar claro/oscuro; muestra 🌙 en modo claro y ☀️ en modo oscuro, con `aria-label` y `title` que describen la acción.
- **Se oculta al bajar**: un `useEffect` escucha el evento `scroll` y le pregunta a `decisionMenu(actualY, ultimoY)` (en `src/lib/scroll.js`, lógica pura testeada en `scroll.test.js`) si hay que mostrar, ocultar o no cambiar nada. Cerca del tope (menos de 80 px) siempre se muestra; al bajar más de 6 px agrega la clase `top-menu--hidden` (que la corre hacia arriba con `translateY(-100%)` y transición de 0,2 s); al subir la vuelve a mostrar. Si el foco de teclado entra a un enlace, `:focus-within` la muestra igual.
- **Compacta en celular (≤ 640 px):** los enlaces del menú ya usan etiquetas cortas ("Consumidor" y "Administrador", definidas en `NAV_LINKS`); la marca dibuja dos nombres (`brand__name--long` "Sistema de Cafetería" y `brand__name--short` "Cafetería") y el CSS muestra uno u otro según el ancho, oculta `.brand__badge` y achica `padding` y `font-size`. Con `flex-wrap: wrap` la barra entra en una sola línea desde 360 px y, en pantallas de 320 px, la navegación pasa a una segunda línea. La marca conserva `aria-label="Sistema de Cafetería — inicio"` para lectores de pantalla.

### 5. Los estilos: `global.css`, `orders.css`, `consumer.css` y `admin.css`

Hay cuatro hojas de estilo, cada una con su responsabilidad:

- **`global.css`** (lo importa `main.jsx`) es la base de toda la maqueta. Se lee de arriba abajo en el mismo orden en que está comentado:
  1. `:root` con **variables de diseño** (`--color-tinta`, `--radio`, etc.). Cambiar un color en un solo lugar cambia toda la paleta. Ahí están los colores de estado de mesa: `--color-mesa-libre` (verde), `--color-mesa-pendiente` (rojo), `--color-mesa-preparacion` (magenta), `--color-mesa-despachada` (cian) y `--color-mesa-cuenta` (ámbar, para "cuenta solicitada"), además de los colores semánticos de avisos y badges (`.banner--*`, `.estado-badge--*`). Debajo del `:root` está el bloque `:root[data-theme='oscuro']` con la misma lista de variables en versión oscura (D42): el tema cambia solo con poner `data-theme="oscuro"` en `<html>`.
  2. Reset mínimo.
  3. Estructura general (`.app-shell`, `.app-main`, `.app-footer`).
  4. Menú superior (`.top-menu*`, `.nav-link*`).
  5. Portada (`.hero`, `.cards`, `.card`, `.panel`) y los **botones reutilizables** (`.button`, `.button--ghost`, `.button--primary`, `.button--sm`, `.button--block`, `.button--xs`). `.button` es `inline-flex` para que los íconos y textos queden alineados.
  6. Estilos de páginas placeholder (quedan como base histórica aunque ya no haya páginas placeholder activas).
  7. Un `@media (max-width: 640px)` para pantallas chicas.
- **`orders.css`** (lo importa `main.jsx`) tiene los estilos que **comparten** el consumidor y el administrador: la tarjeta de orden (`.order-card`), los grupos de pedidos (`.order-group`), las filas de pedido (`.order-list`, `.order-item`) y los badges de estado (`.estado-badge--*`). Antes vivían en `consumer.css` y se movieron acá (D28).
- **`consumer.css`** (lo importa `ConsumerMockup.jsx`) es el estilo propio del consumidor: cabecera, selector de mesa, menú en tarjetas, carrito, modal de pago y los controles de cantidad.
- **`admin.css`** (lo importa `AdminMockup.jsx`) es el estilo del administrador: estructura de la página, cola de pedidos, mapa de mesas, panel de la orden, formulario de cobro y `.button--xs` para las acciones chicas de cada pedido. La sección "5b. Extras del administrador" agrega los estilos de agregar pedidos (`.add-items*`), mesas unidas (`.slaves*`), pedidos cancelados (`.order-item--cancelled`), total final del cobro (`.charge__total--final`) y editor del mapa (`.table-editor*`, `.field--tiny`, `.field--qty`).

**Para mirar:** los colores de estado de mesa están definidos una sola vez como variables en `global.css` y los usan las clases `.table-tile--*` y `.legend-dot--*` de `admin.css`.

### 6. `data/productos.json` y `data/salon.json` — los datos

- `productos.json` tiene `categorias` y `productos`. Cada producto tiene: `id`, `nombre`, `categoria`, `precio`, `descripcion`, `emoji`, `requierePreparacion` y `disponible`.
  - `requierePreparacion: true` marca los elaborados en el momento: una vez que empiezan a prepararse, el pedido ya no se puede editar (regla del anteproyecto).
  - `requierePreparacion: false` marca bebidas envasadas y comidas almacenables (porciones de torta, medialunas, facturas): no pasan por preparación y se pueden editar hasta que se despachan.
- `salon.json` tiene el nombre del local, la lista de `mozos` y la lista de `mesas` (número, sillas y posición `fila`/`columna` que usa el mapa de mesas). Cada mesa tiene `id` (`mesa-1`, `mesa-2`, ...) además de su número, y `esclavaDe`: `null` cuando la mesa no está unida o el id de la mesa principal cuando funciona como esclava. El editor del mapa puede cambiar estas mesas desde la interfaz y los cambios se persisten en el store.

**Para mirar:** el precio es un número entero en pesos (`ARS`), sin centavos. Cuando se muestran totales, se formatean con `formatPrice` de `src/lib/format.js`.

### 7. `src/orders.js` — las reglas puras de las órdenes

Este archivo contiene la lógica de negocio de las órdenes **sin efectos**: no toca `localStorage`, no usa React y no guarda nada. Recibe datos y devuelve datos nuevos. Por eso se entiende y se testea fácil.

Vocabulario que usa:

- **Orden**: la cuenta de una mesa (una por mesa mientras está abierta).
- **Pedido**: cada línea dentro de la orden (un producto con su cantidad). El grupo que el cliente envía se descompone en pedidos individuales para poder prepararlos o despacharlos de a uno.

Qué exporta:

1. **Constantes de estado.**
   - Pedido: `PEDIDO_PENDIENTE = 'pendiente'`, `PEDIDO_EN_PREPARACION = 'en_preparacion'`, `PEDIDO_DESPACHADO = 'despachado'`, `PEDIDO_CANCELADO = 'cancelado'`.
   - Orden: `ORDEN_PENDIENTE`, `ORDEN_EN_PREPARACION`, `ORDEN_DESPACHADA`, `ORDEN_CUENTA_SOLICITADA`, `ORDEN_CERRADA`.
   - Mesa: `MESA_LIBRE = 'libre'`, `MESA_PENDIENTE = 'pendiente'`, `MESA_EN_PREPARACION = 'en_preparacion'`, `MESA_DESPACHADA = 'despachada'`, `MESA_CUENTA_SOLICITADA = 'cuenta_solicitada'`.

2. **Lectura del catálogo.** `getCategorias()`, `getProductos()` y `getProducto(productoId)` leen directamente de `data/productos.json`. Si el producto no existe, `getProducto` devuelve `undefined`.

3. **`buildPedidos({ ordenId, cartItems, ahora, secuenciaInicial = 0 })`** — convierte los ítems del carrito (`[{ productoId, cantidad }]`) en pedidos listos para guardar:
   - valida que el producto exista y que la cantidad sea un entero mayor o igual a 1 (si no, lanza un error);
   - arma el id legible `orden-N-pM` usando la secuencia (por eso `secuenciaInicial` evita choques con pedidos anteriores aunque se hayan borrado);
   - **copia del producto** `nombre`, `precioUnitario` y `requierePreparacion` (snapshot), más `productoId`, `cantidad`, `estado: 'pendiente'` y `agregadoEn`;
   - devuelve `{ pedidos, secuenciaPedidos }`.

4. **`getOrderTotal(orden)`** — suma `precioUnitario × cantidad` de todos los pedidos **no cancelados**. Los cancelados quedan en la orden como historial, pero no suman; una orden sin pedidos activos da 0.

5. **`getOrderState(orden)`** — el estado de la orden **se deriva** de sus pedidos y banderas, no se guarda. El orden de las comprobaciones es la prioridad:
   `cerrada > cuenta_solicitada > pendiente > en_preparacion > despachada`.
   Primero filtra los pedidos cancelados (no se atienden). Si hay al menos un pedido pendiente, la orden está pendiente; si no hay pendientes pero hay alguno en preparación, está en preparación; si todos los pedidos activos se despacharon, está despachada. Una orden con **todos** los pedidos cancelados se considera `despachada`: no queda nada por atender y está lista para cobrar.

6. **Editabilidad y cancelación.**
   - `isOrderEditable(orden)` es verdadero solo si la orden no está cerrada (`cerradaEn`) y no tiene la cuenta pedida (`cuentaSolicitada`).
   - `isPedidoEditable(orden, pedido)` es verdadero solo si la orden es editable y el pedido sigue `pendiente`. Cuando el pedido pasa a `en_preparacion` queda bloqueado (regla del anteproyecto).
   - `isPedidoCancelable(pedido)` es verdadero solo si el pedido está `pendiente` o `en_preparacion`: lo ya despachado no se cancela.

7. **`getActiveOrderForTable(ordenes, mesaId)`** — busca la orden abierta de una mesa (misma `mesaId` y sin `cerradaEn`) o devuelve `null`. Es la función que usan tanto la página consumidor como el selector de mesa para saber si una mesa está ocupada.

8. **Mesas unidas (esclavas).**
   - `getMasterTableId(mesas, mesaId)` devuelve el id de la mesa principal: si la mesa tiene `esclavaDe`, devuelve esa principal; si no, devuelve la misma mesa. Es lo que permite que clickear una esclava abra la orden de su principal.
   - `getSlaveTables(mesas, masterMesaId)` devuelve las mesas cuyo `esclavaDe` es esa principal (la lista de esclavas actuales).

9. **`getTableState(ordenes, mesaId, mesas = [])`** — el **estado de una mesa** para el mapa del administrador. Es un **selector puro**: recibe la lista de órdenes, el id de la mesa y opcionalmente las mesas (para resolver uniones), y devuelve uno de los cinco estados de mesa (`MESA_LIBRE`, `MESA_PENDIENTE`, `MESA_EN_PREPARACION`, `MESA_DESPACHADA`, `MESA_CUENTA_SOLICITADA`).
   - Primero resuelve la principal con `getMasterTableId(mesas, mesaId)`: una mesa esclava toma el estado de la de su principal.
   - Busca la orden abierta de esa principal con `getActiveOrderForTable`; si no hay, devuelve `MESA_LIBRE`.
   - Si hay orden, traduce `getOrderState(orden)`: `cuenta_solicitada` → `MESA_CUENTA_SOLICITADA`, `pendiente` → `MESA_PENDIENTE`, `en_preparacion` → `MESA_EN_PREPARACION`, `despachada` → `MESA_DESPACHADA`.
   - **Nunca se guarda un estado de mesa**: se calcula en cada render desde las órdenes y las uniones (D22, D35). Así el color del mapa no puede quedar desactualizado.

10. **`getPendingQueue(ordenes)`** — la **cola de pedidos pendientes** para el costado del mapa. Otro selector puro:
   - recorre solo las órdenes abiertas (`!orden.cerradaEn`) y se queda con los pedidos en estado `pendiente` (incluye los de órdenes con cuenta solicitada);
   - devuelve `[{ orden, pedido }]` ordenado por `agregadoEn` ascendente: primero el que espera hace más tiempo, y a igual hora desempata por id;
   - no guarda tiempos de espera: solo devuelve los datos de origen para que la vista calcule `formatElapsed(pedido.agregadoEn, now)`.

**Para mirar:** este archivo es el ejemplo más claro de "lógica pura": todas sus funciones se pueden probar con datos inventados, sin navegador ni store. El estado que devuelven es siempre un objeto nuevo (nunca mutan el recibido). `getPendingQueue`, además, no modifica el array recibido: arma uno nuevo y lo ordena a él.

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
   - Si la mesa es **esclava** de otra, el destino es su mesa principal (`getMasterTableId`): la cuenta vive siempre en la principal y una esclava nunca tiene orden propia.
   - Si la mesa (o su principal) ya tiene una orden abierta, agrega los nuevos pedidos a esa misma orden (usando `secuenciaPedidos` como `secuenciaInicial`) y actualiza la secuencia.
   - Si la orden abierta ya tiene la cuenta pedida, no deja agregar más pedidos.
   - Si la mesa no tiene orden abierta, crea una nueva con `id: orden-N`, `numero: N`, `mesaId`, pedidos, `creadaEn`, `cuentaSolicitada: false`, `cuentaSolicitadaEn: null`, `cerradaEn: null` y `secuenciaPedidos`, y avanza `proximoNumeroOrden`.

2. **`updateOrderItemQuantity(orderId, itemId, cantidad)`** — cambia la cantidad de un pedido. Ignora cantidades inválidas (no enteras o menores a 1), órdenes o pedidos inexistentes, pedidos no editables según `isPedidoEditable`, y cambios que dejan la misma cantidad.

3. **`removeOrderItem(orderId, itemId)`** — quita un pedido solo si es editable. Si era el último pedido de la orden, elimina la orden completa, libera las mesas esclavas (la orden terminó) y la mesa queda libre; si quedan otros, reemplaza la lista de pedidos.

4. **`requestBill(orderId)`** — marca `cuentaSolicitada: true` y guarda `cuentaSolicitadaEn`. Ignora órdenes inexistentes, ya cerradas, con la cuenta ya pedida o sin **consumo iniciado** (`hasStartedItems`: ningún pedido en preparación o despachado; si todo sigue pendiente lo que corresponde es cancelar el pedido). A partir de acá la orden queda bloqueada para edición y el carrito del consumidor se deshabilita.

5. **`payOrder(orderId)`** — cierra la orden después del pago simulado: marca `cuentaSolicitada: true` (si no lo estaba, también completa `cuentaSolicitadaEn`) y guarda `cerradaEn`. Ignora órdenes inexistentes, ya cerradas o sin consumo iniciado. Las órdenes cerradas quedan como historial y ya no cuentan como orden activa, así que la mesa se libera y un nuevo envío crea la orden siguiente. También libera las mesas esclavas de la mesa (`esclavaDe: null`): al finalizar la orden las unidas vuelven a estar libres.

   **`cancelOrder(orderId)`** (acción hermana) cancela la orden completa **antes de que empiece la preparación**: solo aplica si `isOrderCancelable` es verdadero (hay pedidos pendientes y ninguno en preparación o despachado). No registra `cobro`; guarda `canceladaEn` y `cerradaEn`, libera las mesas esclavas y la orden pasa a derivar el estado `cancelada`.

Las tres acciones siguientes son del **cliente administrador (mostrador)**:

6. **`prepareOrderItems(orderId, pedidoIds?)`** — manda a preparar pedidos pendientes: pasa su `estado` a `en_preparacion` y guarda `preparacionIniciadaEn`.
   - Si se pasa `pedidoIds` (un array), solo cambia esos ids; si se omite (`undefined`), manda **todos los pendientes** de la orden. Un array vacío no cambia nada (D31).
   - Ignora órdenes inexistentes o cerradas y pedidos que no estén `pendiente`. Si ningún pedido cambió, devuelve `prev`.

7. **`dispatchOrderItems(orderId, pedidoIds?)`** — marca pedidos como despachados (guardando `despachadoEn`).
   - Acepta pedidos en preparación **y también pendientes**: un producto con `requierePreparacion: false` puede pasar directo de `pendiente` a `despachado` (D24).
   - Misma lógica de `pedidoIds`: si se pasa, solo esos; si se omite, todos los no despachados de la orden.
   - Los pedidos **cancelados nunca cambian** (ni con ids): despachar no revive una cancelación.
   - Los pedidos despachados dejan de estar pendientes, así que desaparecen de la cola.

8. **`chargeOrder(orderId, { mozoId, propina, descuento = 0 })`** — cobra la orden y libera la mesa (D26, D33).
   - Valida que exista un mozo del salón con ese `mozoId`, que la `propina` sea un entero ≥ 0, que la orden tenga pedidos y no esté cerrada, y que el `descuento` sea un entero entre 0 y el subtotal de la orden (`getOrderTotal`); si falla algo, devuelve `prev` sin cambios.
   - Marca `cuentaSolicitada: true` (si no lo estaba, completa `cuentaSolicitadaEn`), guarda `cerradaEn` y deja una foto en `cobro: { mozoId, mozoNombre, propina, descuento, subtotal, total, cobradaEn }`, donde `total = subtotal - descuento`.
   - Como `cerradaEn` la vuelve cerrada, un segundo cobro sobre la misma orden se ignora: la acción es **idempotente**.
   - Al cerrar la orden libera las mesas esclavas de la mesa (con el helper interno `liberarEsclavas`).

Las acciones de los **extras del administrador** son:

9. **`cancelOrderItem(orderId, pedidoId)`** — cancela un pedido de la orden (D32).
   - Ignora órdenes inexistentes o cerradas y pedidos inexistentes o no cancelables según `isPedidoCancelable` (solo `pendiente` o `en_preparacion`).
   - Cambia el pedido a `estado: 'cancelado'` y guarda `canceladoEn`. El pedido queda en la orden como historial, pero `getOrderTotal` y `getOrderState` lo ignoran; tampoco lo despacha `dispatchOrderItems` ni lo lista el modal de pago del consumidor.

10. **`setSlaveTables(masterMesaId, slaveIds)`** — actualiza las mesas unidas a una principal (D34).
    - `slaveIds` es la **lista completa** de esclavas que debe tener la principal: las que ya no están se liberan (`esclavaDe: null`).
    - Si alguna validación falla devuelve `prev`: la principal debe existir, no ser esclava de otra y tener orden activa; cada esclava debe existir, no ser la principal, no tener orden propia ni esclavas propias, y no estar tomada por otra principal con orden activa.

11. **`addTable({ numero, sillas, fila, columna })`** — agrega una mesa al mapa (D37).
    - Valida número entero ≥ 1 y único, sillas entero 1..20, fila y columna enteros ≥ 1; si no, devuelve `prev`.
    - Genera el id `mesa-N` con el primer número libre y guarda la mesa con `esclavaDe: null`.

12. **`updateTable(mesaId, cambios)`** — edita número, sillas, fila y/o columna de una mesa existente. Solo cambia los campos presentes en `cambios`; si alguno es inválido (o el número choca con otra mesa), no aplica nada.

13. **`removeTable(mesaId)`** — elimina una mesa del mapa. No elimina si la mesa tiene orden activa ni si es principal de alguna esclava (`getSlaveTables`); en esos casos devuelve `prev`.

**Para mirar:** fijate que las acciones casi no contienen reglas de negocio: preguntan a `orders.js` (`buildPedidos`, `getActiveOrderForTable`, `isPedidoEditable`, `isPedidoCancelable`, `getOrderTotal`, `getSlaveTables`) y se ocupan solo de actualizar el estado de forma inmutable y persistir. Las validaciones de `chargeOrder`, `setSlaveTables` y del editor del mapa viven ahí porque necesitan la foto completa del estado (mozos, órdenes, mesas) antes de aplicar el cambio.

### 10. `src/lib/format.js` — precios, hora y tiempo de espera

El archivo tiene un formateador por tipo de dato, cada uno creado una sola vez:

- **`formatPrice(value)`** usa un `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })`. Devuelve, por ejemplo, `1800` → `"$ 1.800"` (con un espacio no separable antes del número; el test lo normaliza con `\u00a0`). Se usa en `Catalog`, `Cart`, `OrderSummary`, `PaymentSimulation`, `OrderPanel` y en el banner de pago de `ConsumerApp`.
- **`formatClockTime(timestamp)`** usa un `Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })` y convierte una marca de tiempo en la hora local `"HH:MM"`. La usa la tarjeta de la cola para mostrar «Hora 14:05».
- **`formatElapsed(desde, ahora)`** calcula la diferencia en segundos y la devuelve en texto legible: menos de un minuto → `"menos de 1 min"`; menos de una hora → `"20 min"`; una hora o más → `"1 h 15 min"`. Si `ahora` es anterior a `desde`, devuelve el mínimo (nunca un tiempo negativo). La usa la cola para el «Espera ...».

**Para mirar:** si mañana se cambia de moneda, de formato horario o se quieren centavos, se toca solo este archivo.

### 11. `src/lib/useNow.js` — la hora que avanza sola

`useNow(intervalMs = 1000)` es un **hook** que devuelve `Date.now()` actualizado cada segundo. Es el que hace que el tiempo de espera de la cola avance sin recargar la página (D23).

```jsx
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  return now
}
```

- `useState(() => Date.now())` inicializa el estado con la hora actual (la función se ejecuta una sola vez).
- `useEffect` es el lugar para los **efectos**: crea el intervalo con `setInterval` y devuelve una función de limpieza (`clearInterval`). React ejecuta la limpieza cuando el componente se desmonta o cuando cambia `intervalMs`, así el temporizador no queda corriendo para siempre.
- Cada vez que el intervalo actualiza `now`, se re-renderiza el componente que usa el hook; por eso conviene usarlo en el componente más chico posible o pasar `now` como prop (como hace `AdminMockup` con `OrdersQueue`).

**Para mirar:** el hook no persiste nada: el tiempo de espera es puro cálculo de vista sobre `pedido.agregadoEn` y `now`.

### 12. Los tests de lógica: `orders.test.js`, `store.test.js` y `format.test.js`

Todos corren en Node con Vitest, sin navegador:

- `orders.test.js` prueba el catálogo, `buildPedidos` (snapshot de datos, continuación de la secuencia de ids, producto desconocido), `getOrderTotal` (ignora cancelados), la prioridad de `getOrderState` (ignora cancelados y considera `despachada` una orden con todos los pedidos cancelados), `isPedidoCancelable`, la editabilidad según estado de pedido y banderas de la orden, `getActiveOrderForTable` (ignora cerradas y de otras mesas), `getMasterTableId`/`getSlaveTables`, `getTableState` (libre, pendiente, en preparación, despachada y cuenta solicitada, mirando solo la mesa consultada y resolviendo esclavas con `mesas`) y `getPendingQueue` (solo pendientes de órdenes abiertas, ordenados del más antiguo al más reciente, y vacía si no hay).
- `store.test.js` prueba la base del store y además las acciones de órdenes del consumidor (crear la orden, sumar pedidos a la misma orden, carrito vacío, bloqueo con cuenta pedida, editar/quitar pendientes, ignorar pedidos en preparación, borrar la orden al quitar el último pedido, pedir cuenta y pago con cierre —con liberación de esclavas— y nueva orden en la misma mesa) y las del administrador (`prepareOrderItems` por id y sin ids, `dispatchOrderItems` desde preparación y directo desde pendiente, sin ids, `chargeOrder` con mozo/propina/total, rechazo de mozo inexistente, propina inválida y descuento inválido, orden ya cerrada; `cancelOrderItem`, `setSlaveTables`, `addTable`, `updateTable` y `removeTable`).
- `format.test.js` verifica el formato de pesos con separador de miles y sin centavos, la hora `"HH:MM"` y el tiempo transcurrido en sus tres tramos (menos de 1 min, minutos, horas y minutos) y que nunca sea negativo.
- Comparten el patrón de `createMemoryStorage()` (un `localStorage` falso en un `Map`) y `vi.stubGlobal('localStorage', ...)`.

### 13. `src/pages/Home.jsx` — la portada

Ejemplo completo de componente que usa el store:

- `const state = useStore()` lee todo el estado; cuando cambie, la portada se vuelve a dibujar.
- `import productosData from '../../data/productos.json'` importa el JSON (Vite lo convierte a objeto).
- `MOCKUPS.map(...)` recorre un array de configuración y devuelve una tarjeta por cada maqueta; cada `key` es obligatoria para que React identifique los elementos de una lista.
- `handleReset()` pide confirmación con `window.confirm` y llama a `resetState()`.
- El panel de estado muestra mesas, mozos, productos y cantidad de órdenes registradas.

**Para mirar:** el `<Link to="/consumidor">` no recarga la página; el router cambia la ruta en el navegador.

### 14. `src/pages/ConsumerMockup.jsx` y `src/components/consumer/TablePicker.jsx` — entrar por la mesa

`ConsumerMockup` es la página que en el local real se abriría al escanear el QR de la mesa. En la maqueta la mesa se elige por URL:

1. Con `useSearchParams()` lee `searchParams.get('mesa')`.
2. Busca la mesa en `state.mesas` comparando `String(item.numero) === String(mesaParam)` o `item.id === mesaParam`. Así funcionan tanto `/#/consumidor?mesa=3` como `/#/consumidor?mesa=mesa-3`.
3. **Si no encuentra mesa** (no hay parámetro o es inválido), arma una lista de mesas con `ocupada: Boolean(getActiveOrderForTable(state.ordenes, item.id))` y muestra `<TablePicker />`. Al elegir una mesa, `setSearchParams({ mesa: String(elegida.numero) })` actualiza la URL. `TablePicker` dibuja las mesas del salón y marca con "Cuenta abierta" las que tienen una orden activa.
4. **Si hay mesa**, renderiza `<ConsumerApp key={mesa.id} mesa={mesa} onChangeTable={() => setSearchParams({})} />`. La prop `key` hace que React desmonte y monte un `ConsumerApp` nuevo al cambiar de mesa: así el carrito local arranca vacío y no se mezclan mesas. El botón "Cambiar de mesa" vuelve al selector.

**Para mirar:** `ConsumerMockup` importa `../../styles/consumer.css`, resuelve la mesa y delega el resto; no guarda carrito ni maneja órdenes directamente.

### 15. `src/components/consumer/ConsumerApp.jsx` — el orquestador del consumidor

**Botón flotante de celular:** en pantallas chicas el carrito queda debajo del catálogo, así que mientras hay productos sin enviar se muestra un botón fijo abajo (`.floating-cart`) con "Enviar pedido" y el total. Al tocarlo, `handleScrollToCart` hace `cartRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })` sobre el `<aside>` del carrito (el `ref` viaja como prop a `Cart`). En escritorio el botón está oculto por CSS (`display: none`) y el carrito se ve al costado.

Es el componente que une la mesa con todos los demás. Distingue dos tipos de estado:

- **Persistido (store):** `const state = useStore()` lee las órdenes; `getActiveOrderForTable(state.ordenes, mesa.id)` obtiene la orden abierta de la mesa (o `null`). `cuentaPedida` se deriva de esa orden.
- **Local (se pierde al cambiar de mesa o recargar):** `cart` es un objeto `{ [productoId]: cantidad }`, `paymentOpen` indica si el modal de pago está abierto y `ultimaOrdenPagada` guarda el número y total para mostrar el banner de confirmación.

Qué hace:

1. Pide `getCategorias()` y `getProductos()` a `orders.js`.
2. Convierte `cart` a una lista `[{ producto, cantidad }]` con `useMemo` (solo se recalcula si cambia el carrito) y calcula el total del carrito.
3. `addToCart` y `removeFromCart` devuelven objetos nuevos; al llegar a cantidad 0 sacan la clave del objeto.
4. `handleSend()` mapea el carrito a `[{ productoId, cantidad }]` y llama a `sendOrder(mesa.id, ...)`. Si el store lo aplicó (`true`), vacía el carrito local y hace `window.scrollTo({ top: 0, behavior: 'smooth' })` para subir hasta el resumen de la cuenta (que queda arriba del catálogo).
5. `handlePay()` calcula el total con `getOrderTotal(orden)`, llama a `payOrder(orden.id)`, cierra el modal, guarda `ultimaOrdenPagada` y vacía el carrito.

Qué dibuja: cabecera con número de mesa, sillas y estado de la cuenta (o "mesa libre"); el botón "Cambiar de mesa"; el banner de pago acreditado si corresponde; `<OrderSummary />` solo si hay orden abierta; `<Catalog />` y `<Cart />` en dos columnas; `<PaymentSimulation />` cuando `paymentOpen` y hay orden; y el enlace para volver a la portada.

**Para mirar:** los componentes hijos no llaman al store: reciben datos por props y avisan con callbacks (`onAdd`, `onSend`, `onRequestBill`, `onPay`, etc.). Eso los hace fáciles de leer y reutilizar.

### 16. `src/components/consumer/Catalog.jsx` y `Cart.jsx` — el menú y la cola local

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

### 17. `src/components/consumer/OrderSummary.jsx` — la cuenta de la mesa

Es la vista de la orden ya enviada. Se apoya en `orders.js`:

- `estado = getOrderState(orden)` y `total = getOrderTotal(orden)` se calculan en cada render.
- `GRUPOS` define los tres grupos de pedidos (`pendiente`, `en_preparacion`, `despachado`) con su título y una nota explicativa. Por cada grupo filtra `orden.pedidos` y no dibuja los vacíos.
- Por cada pedido calcula `editable = isPedidoEditable(orden, pedido)`. Si es editable muestra los botones `−` / `+` (el `−` se deshabilita en cantidad 1) y el botón "Quitar"; llama a `onChangeQuantity(pedido.id, cantidad)` y `onRemoveItem(pedido.id)`. Si no es editable, solo muestra "cantidad × nombre", precio unitario y subtotal.
- La cabecera dice "Cuenta N° N" y una etiqueta con el texto legible de `ESTADO_LABELS`.
- Al pie muestra el total acumulado y decide las acciones con dos derivaciones: `consumoIniciado = hasStartedItems(orden)` y `puedeCancelar = isOrderCancelable(orden)`.
  - Si **no hay consumo iniciado** (todos los pedidos pendientes o cancelados) no se muestra ni "Pedir la cuenta" ni "Pagar": en su lugar aparece "Cancelar pedido" (`onCancelOrder`), que cancela la orden sin cobrar.
  - Si **hay consumo iniciado** (algún pedido en preparación o despachado) aparecen "Pedir la cuenta" (`onRequestBill`) —o el aviso "Pediste la cuenta..." si ya se pidió— y "Pagar con Mercado Pago (simulado)" (`onPay`).

**Para mirar:** el componente no decide quién es editable: delega en `isPedidoEditable`. Si cambia la regla del anteproyecto, se cambia en `orders.js` y la interfaz se adapta sola.

### 18. `src/components/consumer/PaymentSimulation.jsx` — el pago simulado

- Recibe `orden`, `onConfirm` y `onCancel`; calcula el total con `getOrderTotal(orden)`.
- Dibuja un fondo oscuro (`modal-backdrop`) que cierra al hacer click fuera y una caja `role="dialog"` con `aria-modal`, que detiene la propagación del click para que no se cierre al tocar adentro.
- Muestra el detalle de los pedidos y el total, y dos botones: "Confirmar pago simulado" y "Cancelar".
- No llama al store: `onConfirm` es `handlePay` de `ConsumerApp`, que ejecuta `payOrder` y cierra el modal.

**Para mirar:** es el ejemplo más claro de simulación de la maqueta: en el proyecto real este paso redirige a la pasarela; acá solo confirma y cierra la orden.

### 19. `src/pages/ConsumerMockup.test.jsx` — smoke tests de la interfaz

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

### 20. `src/components/admin/TableMap.jsx` — el mapa de mesas

Es la grilla del salón que ve el administrador. Recibe dos props: `mesas` (cada mesa con su `estado` ya calculado) y `onSelectMesa`.

- Arriba dibuja la **leyenda**: un punto de color y el texto legible por cada uno de los cinco estados (`ESTADOS_LEYENDA` y `ESTADO_LABELS`).
- La grilla se arma con `CSS Grid`: cuenta las columnas con `Math.max(1, ...mesas.map((mesa) => mesa.columna ?? 1))` y ubica cada mesa con `gridRow: mesa.fila` y `gridColumn: mesa.columna` (los datos salen de `data/salon.json`).
- Cada mesa es un `<button>` con clase `table-tile table-tile--${mesa.estado}`: el color sale de la variable CSS correspondiente en `global.css`. Muestra número, sillas y estado.
- Si la mesa está `MESA_LIBRE`, el botón queda `disabled`: una mesa libre no tiene orden para abrir. Si está ocupada, `onClick` llama a `onSelectMesa(mesa)`.

**Para mirar:** `TableMap` no sabe nada de órdenes ni del store: solo pinta el `estado` que le llega por props. Si mañana se agrega un estado de mesa, se suma a las constantes de `orders.js`, a los `ESTADO_LABELS`/`ESTADOS_LEYENDA` de este componente y a los colores de `global.css`.

### 21. `src/components/admin/OrdersQueue.jsx` — la cola de pendientes

Es la columna izquierda con las tarjetas de los pedidos pendientes. Recibe `cola` (el resultado de `getPendingQueue`), `mesasPorId`, `now` y `onSelect`.

- El título muestra la cantidad con `cola.length`. Si no hay pendientes muestra «No hay pedidos pendientes.».
- Por cada `{ orden, pedido }` dibuja una tarjeta (`<button>`): mesa (buscada en `mesasPorId[orden.mesaId]`), número de orden, `cantidad × nombre`, hora (`formatClockTime(pedido.agregadoEn)`) y tiempo de espera (`formatElapsed(pedido.agregadoEn, now)`).
- Al clickear la tarjeta llama a `onSelect(orden.id)`, que en `AdminMockup` abre el panel de esa orden.
- El tiempo de espera **no se guarda**: se recalcula en cada render con el `now` que llega del hook `useNow`. Cuando un pedido se despacha deja de estar pendiente y desaparece de la cola en el siguiente render.

**Para mirar:** la tarjeta recibe `now` por prop en lugar de usar `useNow` ella misma. Así el temporizador vive en un solo componente (`AdminMockup`) y no uno por tarjeta.

### 22. `src/components/admin/AddItemsForm.jsx` — agregar pedidos desde el mostrador

Es el formulario que permite al mozo cargar productos como en la cafetería clásica (S3, D36). Recibe `onAdd` y `disabled`.

- Lee los productos con `getProductos()` y guarda en estado local `productoId` (arranca con el primer producto) y `cantidad` (string `'1'`, porque el `<input>` es controlado).
- `handleSubmit` frena el envío del formulario, valida que la cantidad sea un entero ≥ 1, llama a `onAdd([{ productoId, cantidad }])` y resetea la cantidad a `'1'`. No modifica el catálogo ni el store directement.
- Si `disabled` es verdadero (la cuenta ya fue pedida) deshabilita el `<select>`, el input y el botón, y muestra el aviso de que no se pueden agregar más pedidos.

**Para mirar:** el componente solo arma el item; en `AdminMockup` el `onAdd` se conecta a `sendOrder(mesaId, items)`, la misma acción que usa el consumidor. Por eso sumar un pedido desde el mostrador crea un `orden-N-pM` nuevo pendiente en la misma orden y se persiste igual que cualquier otro.

### 23. `src/components/admin/TableEditor.jsx` — el editor del mapa

Es el modal que se abre con el botón «Editar mapa» (S2, D37, D38). Recibe `mesas`, `onAdd`, `onUpdate`, `onRemove` y `onClose`.

- La lista de mesas muestra por fila el id y cuatro inputs de número, sillas, fila y columna. Son **no controlados** (`defaultValue` y una `key` derivada del valor) y aplican el cambio en `onBlur`, no en cada tecla: `handleBlur` valida que sea entero ≥ 1 y distinto del actual, y llama a `onUpdate(mesa.id, { [campo]: valor })`.
- Cada fila tiene un botón «Eliminar» que llama a `onRemove(mesa.id)`. El store se niega si la mesa tiene orden activa o si es principal de esclavas.
- El formulario «Agregar mesa» es controlado (`nueva` con número, sillas, fila y columna). `handleAdd` valida que todos sean enteros ≥ 1 y que el número no exista ya (si no, muestra un error con `role="alert"`); si está bien llama a `onAdd(datos)` y limpia el formulario. El store vuelve a validar todo, incluido el rango de sillas 1..20.

**Para mirar:** las reglas de verdad están en `store.js` (`addTable`, `updateTable`, `removeTable`); el editor solo valida lo básico para dar un mensaje claro y después delega. Los cambios se persisten en localStorage como cualquier otra acción del store.

### 24. `src/components/admin/OrderPanel.jsx` — el panel de la orden

Es el modal a pantalla completa que se abre sobre el mapa (D27). Recibe `orden`, `mesa`, `mozos`, `esclavas`, `candidatas`, `onClose`, `onPrepare`, `onDispatch`, `onCancelItem`, `onAddItems`, `onSetSlaves` y `onCharge`.

- Igual que `OrderSummary`, calcula `estado = getOrderState(orden)`, `total = getOrderTotal(orden)` (sin cancelados) y `totalDespachado = getDispatchedTotal(orden)` en cada render.
- Agrupa los pedidos con `GRUPOS` (pendientes, en preparación, despachados y **cancelados**) y muestra, por pedido, `cantidad × nombre`, precio unitario, subtotal y los botones de acción según su estado:
  - un pedido **pendiente** ofrece «Mandar a preparar» y «Despachar» (este último para productos sin preparación);
  - uno **en preparación** ofrece «Marcar despachado»;
  - uno **despachado** no ofrece acciones;
  - un pedido cancelado aparece con la clase `order-item--cancelled` (tachado) y no suma al total;
  - si `isPedidoCancelable(pedido)` es verdadero (pendiente o en preparación) ofrece «Cancelar», que llama a `onCancelItem(pedido.id)`.
- Arriba tiene las acciones **grupales**: «Mandar a preparar todo» manda los ids de todos los pendientes y «Marcar despachado todo» los de todos los no despachados. Si no hay nada que hacer, el botón queda deshabilitado.
- Si la orden tiene `cuentaSolicitada` avisa que la mesa está lista para cobrar.
- Después de los grupos muestra el **total acumulado de despachados** (`getDispatchedTotal`): el monto de los pedidos ya entregados. Los pendientes y en preparación se ven solo con su monto individual, como pide el anteproyecto.
- La sección **Agregar pedidos a la orden** monta `<AddItemsForm onAdd={onAddItems} disabled={orden.cuentaSolicitada} />`.
- La sección **Mesas unidas** lista `esclavas` con un botón «Desunir» por cada una (llama a `onSetSlaves` con la lista sin esa mesa) y, si hay `candidatas`, un `<select>` + botón «Unir mesa» que arma la lista actual más la elegida.
- Al pie está el **formulario de cobro**: un `<select>` con los mozos del salón (`mozos`), inputs para propina y **descuento** (ambos opcionales), el **total de la cuenta**, la línea de descuento si aplica y el **total a cobrar**.
  - `descuentoValido` exige un entero entre 0 y el total de la cuenta; `totalACobrar` es `total - descuento` cuando es válido.
  - `handleCharge` convierte propina y descuento vacíos en 0, valida propina entera ≥ 0 y descuento válido (si no, muestra el error y no llama al padre); si está bien llama a `onCharge({ mozoId, propina, descuento })`.
- El estado local (`mozoId`, `propina`, `descuento`, `mesaElegida`, `error`) vive en el panel y se reinicia con la `key` de la orden cuando el panel cambia de cuenta.

**Para mirar:** el panel no llama al store: recibe la orden por props y avisa con callbacks. `onPrepare` y `onDispatch` reciben **una lista de ids** o `undefined` (que significa "todos"); un array vacío no hace nada. Los botones individuales arman `[pedido.id]` y los grupales arman el array completo. `onSetSlaves` recibe siempre la lista **completa** de esclavas que debe quedar.

### 25. `src/pages/AdminMockup.jsx` — el orquestador del mostrador

Es la página que une todo el administrador:

1. `const state = useStore()` lee el estado del local (mesas, mozos, órdenes).
2. `const now = useNow(1000)` provee la hora que avanza cada segundo para la cola.
3. `selectedOrderId` es la orden que se muestra en el panel (`null` = panel cerrado) y `editorOpen` indica si está abierto el editor del mapa.
4. Deriva en cada render:
   - `cola = getPendingQueue(state.ordenes)`;
   - `mesasEnMapa = state.mesas.map((mesa) => ({ ...mesa, estado: getTableState(state.ordenes, mesa.id, state.mesas) }))`, pasando `mesas` para que las esclavas tomen el estado de su principal;
   - `esclavas = getSlaveTables(state.mesas, ordenSeleccionada.mesaId)` y `candidatas` (mesas libres, sin orden activa, sin esclavas propias y no tomadas por otra principal con orden activa) para las secciones del panel;
   - `mesasPorId` para mostrar el número de mesa en la cola y el panel.
5. `handleSelectMesa(mesa)` resuelve la principal con `getMasterTableId(state.mesas, mesa.id)` y busca su orden activa con `getActiveOrderForTable`: así clickear una esclava abre la orden de su principal. Las mesas libres no tienen orden y además `TableMap` las deshabilita.
6. `handleCharge(datosCobro)` llama a `chargeOrder(ordenSeleccionada.id, datosCobro)` y cierra el panel: al liberarse la mesa (y sus esclavas), el mapa se actualiza solo.
7. Renderiza el encabezado (con la cantidad de cuentas abiertas y el botón «Editar mapa» que abre `TableEditor`), el layout de dos columnas (`OrdersQueue` a la izquierda y `TableMap` a la derecha) y, si hay orden seleccionada, `<OrderPanel key={ordenSeleccionada.id} ... />`. La `key` reinicia el estado local del panel (propina, descuento, mesa elegida) al cambiar de orden (D40).
8. Conecta las acciones del panel directo con el store: `prepareOrderItems`, `dispatchOrderItems`, `cancelOrderItem`, `sendOrder` (agregar pedidos reutiliza la acción del consumidor), `setSlaveTables` y `chargeOrder`. Con `editorOpen` renderiza `<TableEditor>` conectado a `addTable`, `updateTable` y `removeTable`.

**Para mirar:** las acciones del panel se conectan directo con el store (`prepareOrderItems`, `dispatchOrderItems`, `chargeOrder`, `cancelOrderItem`, `sendOrder`, `setSlaveTables`). El estado de las mesas, la cola y las listas de esclavas/candidatas son **derivaciones** de `state.ordenes` y `state.mesas`: no hay ningún `useState` para ellos.

### 26. `src/pages/AdminMockup.test.jsx` — smoke tests del administrador

Siguen el mismo patrón que `ConsumerMockup.test.jsx`: `renderToStaticMarkup`, `MemoryRouter` y un `localStorage` falso en memoria con `resetState()` en `beforeEach`. Usan dos helpers: `render()` para la página y `renderPanel(state)` para el panel con props simuladas. Tienen dos bloques:

- **`AdminMockup`**: sin pedidos muestra la cola vacía («No hay pedidos pendientes»), las mesas libres del salón y el botón «Editar mapa»; después de `sendOrder` muestra la tarjeta con mesa, número de orden, cantidad y el texto «Espera», y el estado «Pedido sin atender».
- **`OrderPanel`**: arma la orden con `sendOrder`, le pasa la orden, la mesa, los mozos y las props de los extras, y verifica que aparezcan los grupos, el total formateado, los botones grupales, «Cancelar», «Agregar pedidos a la orden», «Mesas unidas», «Descuento (opcional)», «Total a cobrar» y el formulario de cobro con los mozos del salón. Otros casos verifican el total acumulado solo de despachados y que un pedido cancelado aparezca en «Cancelados» con la clase `order-item--cancelled` y fuera del total.

**Para mirar:** como no hay DOM, no se pueden simular clicks (preparar, despachar, cobrar); las acciones se prueban en `store.test.js` y el render en estos smoke tests.

### 27. `src/pages/NotFound.jsx` — la página 404

`NotFound` es la página del `path="*"`: se muestra cuando la URL no coincide con ninguna ruta conocida.

`PlaceholderPage.jsx` se eliminó en una entrega anterior porque ya no quedaban páginas placeholder activas (D29).

### 26. `src/lib/theme.js`, `src/lib/useTheme.js` y el modo oscuro

El tema es una preferencia de pantalla, no un dato del local: por eso vive aparte del store.

- **`theme.js`** (lógica pura, testeada en `theme.test.js`):
  - `THEME_KEY = 'sistema-cafeteria-demo:tema'` es la clave de localStorage donde se guarda la elección manual, separada del estado del local (D42).
  - `getSystemTheme()` pregunta a `window.matchMedia('(prefers-color-scheme: dark)')`; si no hay `window` ni `matchMedia` (tests, SSR) devuelve claro.
  - `getInitialTheme()` usa lo guardado si es `claro` u `oscuro` válido; si no, sigue al sistema.
  - `applyTheme(theme)` escribe `document.documentElement.dataset.theme = theme`, o sea `<html data-theme="claro|oscuro">`. Ese atributo es lo único que mira el CSS.
  - `saveTheme(theme)` guarda la elección; todos los accesos a `localStorage` y `document` están protegidos para no romper en Node.
- **`useTheme.js`** es el hook de React:
  - `useState(() => getInitialTheme())` guarda el tema en estado;
  - `useEffect(() => applyTheme(theme), [theme])` sincroniza el atributo del `<html>` con React;
  - `toggleTheme()` calcula el opuesto, lo guarda con `saveTheme` y actualiza el estado (por eso la elección manual manda sobre el sistema de ahí en más).
- **`main.jsx`** llama a `applyTheme(getInitialTheme())` antes de montar React para que la página no arranque clara y salte a oscura (parpadeo).
- **`TopMenu.jsx`** usa el hook y dibuja el botón `.theme-toggle` con `aria-label` y `title` ("Cambiar a modo oscuro" / "Cambiar a modo claro"); su smoke test está en `TopMenu.test.jsx`.
- En **CSS**, el tema oscuro es solo el bloque `:root[data-theme='oscuro']` de `global.css`: define los mismos nombres de variables con otros valores (y `color-scheme: dark` para que los `select` e `input` nativos también se vean oscuros). Ningún componente consulta el tema.

**Para mirar:** si mañana se quiere otro tema (por ejemplo alto contraste), alcanza con otro bloque `:root[data-theme='...']` y un valor nuevo en `theme.js`; los componentes no cambian.

## Flujo completo de una orden en el local

Este es el circuito que pide el anteproyecto, con el archivo o la función que interviene en cada paso. Los dos clientes (consumidor y administrador) comparten el mismo store; por eso el pedido que carga una mesa aparece en el mapa y en la cola del mostrador sin ningún servidor de por medio.

```text
CLIENTE CONSUMIDOR (mesa 2)                     CLIENTE ADMINISTRADOR (mostrador)
─────────────────────────                       ──────────────────────────────────
Elegir mesa (?mesa=N o TablePicker)
  └─ Catalog → cart → Cart "Enviar pedido"
       └─ sendOrder(mesaId, cartItems)
            └─ buildPedidos (snapshot del catálogo)
                 └─ orden + pedidos pendientes en localStorage
                                                  └─ getTableState → mesa en rojo
                                                  └─ getPendingQueue → tarjeta en la cola
                                                  └─ click en mesa o tarjeta → OrderPanel
                                                       └─ prepareOrderItems → "en_preparación"
                                                            └─ getTableState → mesa magenta
                                                       └─ dispatchOrderItems → "despachado"
                                                            └─ getTableState → mesa cian
                                                            └─ sale de getPendingQueue
OrderSummary ve los estados actualizados
  └─ "Pedir la cuenta" → requestBill
       └─ cuenta_solicitada → mesa ámbar
                                                  └─ OrderPanel → chargeOrder(mozo, propina, descuento)
                                                       └─ cobro + cerradaEn + liberarEsclavas → mesas libres
```

1. **Elegir mesa.** `ConsumerMockup` lee `?mesa=N`; si no hay, `TablePicker` permite elegir una mesa del salón. La mesa ya ocupada aparece con "Cuenta abierta" gracias a `getActiveOrderForTable`.
2. **Elegir productos.** `Catalog` llama a `onAdd` / `onRemove`, que actualizan el objeto `cart` local de `ConsumerApp`. Todavía no toca el store.
3. **Carrito.** `Cart` muestra los productos y el total del carrito; "Enviar pedido" ejecuta `handleSend`.
4. **Enviar (`sendOrder`).** Si la mesa no tiene orden abierta, se crea `orden-N` (con `numero` y `proximoNumeroOrden`); si ya tiene, los nuevos pedidos se agregan a esa misma orden con ids `orden-N-pM` que continúan la secuencia. `buildPedidos` guarda el **snapshot** de nombre, precio unitario y `requierePreparacion`, y todos los pedidos nacen `pendiente`.
5. **Orden en el store.** `setState` guarda en `localStorage` y notifica; `useStore` hace que la interfaz se vuelva a dibujar con la orden nueva. Ahora `getPendingQueue` incluye el pedido y `getTableState` devuelve `pendiente` (rojo).
6. **Ver y editar pendientes (consumidor).** `OrderSummary` muestra la cuenta separada en pendientes, en preparación y despachados. Los pendientes de una orden abierta son editables: `updateOrderItemQuantity` cambia cantidades y `removeOrderItem` quita un pedido; si se quita el último, la orden se elimina y la mesa se libera. Cuando un pedido pasa a `en_preparacion` (por ejemplo, cuando el administrador lo manda a preparar), `isPedidoEditable` devuelve `false` y la interfaz ya no ofrece controles; los productos con `requierePreparacion: false` pueden saltar de pendiente a despachado sin pasar por preparación, así que se editan hasta ese momento.
7. **La cola y el mapa (administrador).** `AdminMockup` deriva la cola con `getPendingQueue(state.ordenes)` y el estado de cada mesa con `getTableState(state.ordenes, mesa.id, state.mesas)`. `OrdersQueue` muestra las tarjetas por antigüedad con hora y tiempo de espera que actualiza `useNow`; `TableMap` pinta cada mesa según el estado (las esclavas toman el de su principal). Al clickear una tarjeta o una mesa ocupada se abre `OrderPanel`; si se clickea una esclava, `getMasterTableId` resuelve la principal y abre su orden.
8. **Mandar a preparar.** Desde el panel, «Mandar a preparar» (individual) pasa `[pedido.id]` a `prepareOrderItems`; «Mandar a preparar todo» pasa todos los ids pendientes. Los pedidos quedan `en_preparacion`, la mesa pasa a magenta y el cliente ya no puede editarlos.
9. **Despachar.** «Marcar despachado» / «Despachar» llama a `dispatchOrderItems`; los pedidos quedan `despachado` y salen de la cola. La mesa pasa a cian si todos están despachados. El mozo ya llevó los productos a la mesa.
10. **Pedir la cuenta (consumidor).** `requestBill` marca `cuentaSolicitada`; el estado derivado de la orden pasa a `cuenta_solicitada`, se bloquean nuevas ediciones, el catálogo/carrito se deshabilitan y la mesa pasa a ámbar en el mapa del administrador.
11. **Cobrar (administrador).** `OrderPanel` muestra el formulario de cobro con el `<select>` de mozos, la propina y el descuento opcional. Al confirmar llama a `chargeOrder(orden.id, { mozoId, propina, descuento })`, que valida (mozo del salón, propina y descuento enteros, descuento ≤ subtotal), guarda `cobro { mozoId, mozoNombre, propina, descuento, subtotal, total, cobradaEn }` con `total = subtotal - descuento` y cierra la orden (`cerradaEn`). También libera las mesas esclavas de la mesa. La mesa queda libre (verde) y un nuevo pedido crea la orden siguiente.
12. **Camino alternativo: pago desde el celular (simulado).** "Pagar con Mercado Pago (simulado)" abre `PaymentSimulation`. Al confirmar, `handlePay` llama a `payOrder`, que guarda `cerradaEn` sin registrar mozo ni propina y libera las esclavas de la mesa; la mesa también queda libre y se muestra el banner "Pago acreditado (simulado)...". No hace falta pedir la cuenta antes para pagar.
13. **Extras del mostrador.** En `OrderPanel` el mozo puede agregar pedidos con `AddItemsForm` (que llama a `sendOrder` sobre la mesa de la orden), cancelar pedidos no despachados con «Cancelar» (`cancelOrderItem`: queda en «Cancelados», tachado y fuera de totales y del estado derivado), unir o desunir mesas (`setSlaveTables` con la lista completa) y abrir «Editar mapa» (`TableEditor` → `addTable`, `updateTable`, `removeTable`). El consumidor no ve estas acciones (D39).

**Ejemplo con mesa unida y descuento.** La mesa 2 tiene una orden abierta. Desde su `OrderPanel` se une la mesa 3 como esclava (`setSlaveTables('mesa-2', ['mesa-3'])`), que sigue sin orden propia pero pasa a mostrarse con el estado de la mesa 2 porque `getTableState` resuelve la principal con `getMasterTableId`; al clickear la mesa 3 se abre la orden de la mesa 2. El mozo agrega una medialuna con `AddItemsForm` (`sendOrder('mesa-2', ...)`) y cancela un pedido pendiente con «Cancelar» (`cancelOrderItem`): ese pedido queda en «Cancelados» con clase `order-item--cancelled` y deja de sumar en `getOrderTotal`. Cuando el cliente pide la cuenta, el `OrderPanel` carga un descuento de $500: `handleCharge` valida que sea entero y ≤ total, `chargeOrder` guarda `cobro { subtotal, descuento: 500, total: subtotal - 500, ... }` y libera las esclavas (`esclavaDe: null`), así que las mesas 2 y 3 vuelven a quedar libres en el mapa.

**Para mirar:** fijate que el paso del consumidor y el del administrador se sincronizan **sin llamarse entre sí**: ambos leen y escriben el mismo store. Si abrís `/#/consumidor?mesa=2` y `/#/administrador` en dos pestañas, el evento `storage` hace que los cambios de una aparezcan en la otra (D10).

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
| Pedido cancelado | Pedido que quedó en estado `cancelado` con `canceladoEn` como historial; no se atiende ni se cobra (`getOrderTotal` y `getOrderState` lo ignoran). |
| Lógica pura | Funciones que solo reciben datos y devuelven datos nuevos, sin localStorage, React ni efectos (`src/orders.js`). |
| Estado derivado | Valor que se calcula a partir de otros datos en vez de guardarse (estado de la orden, estado de la mesa, cola de pendientes, editabilidad, mesa ocupada). |
| Selector puro | Función que recibe datos y devuelve una parte derivada sin modificar nada (`getTableState`, `getPendingQueue`, o el selector que se le pasa a `useStore`). |
| Mostrador | El cliente administrador: mapa de mesas, cola de pedidos y panel de la orden. |
| Mesa libre / ocupada | Libre: sin orden abierta (`MESA_LIBRE`). Ocupada: tiene una orden sin cerrar; su color sale de `getTableState`. |
| Mesa principal / esclava | Principal: la mesa que inició la orden. Esclava: mesa unida con `esclavaDe` apuntando a la principal; toma su estado en el mapa y clickearla abre la orden de la principal (`getMasterTableId`, `getSlaveTables`). |
| Mesas unidas | Configuración de esclavas de una principal, guardada como `esclavaDe` en cada mesa; se actualiza con la lista completa en `setSlaveTables` y se libera al cerrar la orden. |
| Descuento | Monto entero en pesos entre 0 y el subtotal que el mostrador aplica al cobrar; `cobro` guarda `subtotal`, `descuento` y `total`. |
| Cola de pedidos | Lista derivada de los pedidos `pendiente` de órdenes abiertas, ordenada por `agregadoEn` ascendente (`getPendingQueue`). |
| Tiempo de espera | Diferencia entre la hora actual (`useNow`) y `pedido.agregadoEn`, formateada con `formatElapsed`; no se guarda. |
| Snapshot | Copia de los datos del producto tomada al enviar el pedido para que cambios futuros del catálogo no alteren la cuenta. |
| Query param | Parámetro después de `?` en la URL; acá `?mesa=N` representa el QR de la mesa. |
| Modal | Ventana superpuesta que bloquea el resto de la pantalla hasta confirmar o cancelar (`PaymentSimulation`, `OrderPanel`, `TableEditor`). |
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
10. Abrí `/#/administrador` en una pestaña y `/#/consumidor?mesa=2` en otra; enviá un pedido desde la mesa y mirá cómo la mesa 2 pasa a rojo en el mapa y el pedido aparece en la cola del mostrador sin recargar.
11. Con un pedido pendiente en la mesa 2, abrí el panel desde la cola y mandalo a preparar. Verificá en la pestaña del consumidor que el pedido ya no se puede editar y que en el mapa la mesa pasa a magenta.
12. Despachalo desde el panel: la tarjeta debe salir de la cola y la mesa pasar a cian. Después, pedí la cuenta desde el consumidor y mirá la mesa en ámbar en el mapa.
13. Agregá un test en `src/orders.test.js` que compruebe que `getPendingQueue` incluye pedidos pendientes de una orden con `cuentaSolicitada: true` y excluye los de una orden cerrada; y otro en `src/store.test.js` que verifique que `dispatchOrderItems` deja pasar directo de pendiente a despachado un producto con `requierePreparacion: false`.
14. Escribí un test de lógica para `chargeOrder`: comprobá que rechaza una propina negativa o decimal y que, al cobrar, la mesa queda sin orden activa según `getActiveOrderForTable`.
15. Agregá un test en `src/orders.test.js` que verifique que `getOrderTotal` y `getOrderState` ignoran los pedidos cancelados, y que una orden con todos los pedidos cancelados queda `despachada`.
16. Abrí `/#/administrador`, creá una orden en la mesa 2, abrí su panel y uní la mesa 3 como esclava. Verificá en localStorage que `mesa-3` tiene `esclavaDe: 'mesa-2'`, que el mapa pinta la mesa 3 igual que la 2 y que clickear la 3 abre la orden de la mesa 2.
17. En el mismo panel, agregá un pedido con «Agregar pedidos a la orden», cancelá otro con «Cancelar» y cobrá con un descuento de $500. Comprobá en el `cobro` guardado que `total = subtotal - 500` y que las mesas 2 y 3 quedan con `esclavaDe: null` y libres en el mapa.
18. Abrí «Editar mapa», cambiá las sillas de la mesa 1 y agregá una mesa nueva; recargá la página y verificá que los cambios persisten en localStorage. Intentá eliminar una mesa con orden activa y confirmá que no se borra.
19. Cambiá el tema con el botón del menú y mirá DevTools → Application → Local Storage: aparece la clave `sistema-cafeteria-demo:tema`. Después tocá "Reiniciar datos de la maqueta" y comprobá que el tema elegido se mantiene.
20. Cambiá `--color-acento` dentro de `:root[data-theme='oscuro']` en `global.css` y mirá cómo cambia el acento de toda la web en modo oscuro con un solo valor.
21. Abrí `/#/consumidor?mesa=2`, enviá un pedido y mirá que solo aparece «Cancelar pedido»; después mandalo a preparar desde `/#/administrador` y verificá que en el consumidor aparecen «Pedir la cuenta» y «Pagar con Mercado Pago (simulado)».
