# Guía didáctica de lectura del código

Documento vivo. Explica **cómo leer** el código de la maqueta, en qué orden, y qué conceptos hay que entender en cada archivo. Se actualiza con cada entrega: cuando se agregue una página o un módulo nuevo, se suma un capítulo.

> Idea general: la maqueta es una aplicación **React** que se construye con **Vite**. Todo el estado del local vive en un solo módulo (`src/store.js`), las páginas leen de ahí y los estilos están en `styles/global.css`.

## Cómo está armado el sitio (mapa mental)

```text
index.html
  └─ <div id="root">  +  <script src="/src/main.jsx">
       └─ main.jsx   monta React y envuelve todo con <HashRouter>
            └─ App.jsx   decide qué página mostrar según la URL
                 └─ Layout   menú superior + <Outlet /> + pie
                      └─ página activa
                           ├─ Home
                           ├─ ConsumerMockup ─┐
                           ├─ AdminMockup ────┴─ usan PlaceholderPage
                           └─ NotFound
```

Datos y estado:

```text
data/productos.json ──► Home (conteo en la portada)
data/salon.json     ──► store.js (estado inicial) ──► useStore() ──► componentes
                              │
                              └── localStorage
```

## Conceptos que vas a encontrar

| Concepto | Dónde aparece | En una frase |
| --- | --- | --- |
| **Componente** | Todo archivo `.jsx` | Función que devuelve la interfaz (JSX) de un pedazo de pantalla. |
| **Props** | `PlaceholderPage`, `TopMenu` | Datos que un componente recibe de su padre, como parámetros. |
| **Estado** | `store.js`, `useStore` | Datos que cambian con el tiempo y hacen re-renderizar lo que los lee. |
| **Hook** | `useStore` | Función que empieza con `use` y conecta un componente con el ciclo de vida de React. |
| **Router** | `main.jsx`, `App.jsx` | Relaciona una URL con el componente que se dibuja. |
| **Módulo ES** | Todos los `import` / `export` | Cada archivo exporta cosas y otros las importan. Vite los empaqueta en el build. |
| **localStorage** | `store.js` | Almacén de pares clave/valor del navegador; sobrevive al cierre de la pestaña. |
| **JSON** | `data/*.json` | Formato de texto para datos; `import` lo convierte en objeto JavaScript en tiempo de build. |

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

### 5. `styles/global.css` — los estilos

Se lee de arriba abajo en el mismo orden en que está comentado:

1. `:root` con **variables de diseño** (`--color-tinta`, `--radio`, etc.). Cambiar un color en un solo lugar cambia toda la paleta.
2. Reset mínimo.
3. Estructura general (`.app-shell`, `.app-main`, `.app-footer`).
4. Menú superior (`.top-menu*`, `.nav-link*`).
5. Portada (`.hero`, `.cards`, `.card`, `.panel`).
6. Páginas placeholder.
7. Un `@media (max-width: 640px)` para pantallas chicas.

**Para mirar:** los colores de estado de mesa ya están definidos como variables (`--color-mesa-libre`, `--color-mesa-pendiente`, `--color-mesa-preparacion`, `--color-mesa-despachada`). Los va a usar el mapa de mesas del administrador.

### 6. `data/productos.json` y `data/salon.json` — los datos

- `productos.json` tiene `categorias` y `productos`. Cada producto tiene: `id`, `nombre`, `categoria`, `precio`, `descripcion`, `emoji`, `requierePreparacion` y `disponible`.
  - `requierePreparacion: true` marca los elaborados en el momento: una vez que empiezan a prepararse, el pedido ya no se puede editar (regla del anteproyecto).
- `salon.json` tiene el nombre del local, la lista de `mozos` y la lista de `mesas` (número, sillas y posición `fila`/`columna` para el futuro mapa).

**Para mirar:** el precio es un número entero en pesos (`ARS`), sin centavos. Cuando se sumen totales, se formatea con `Intl.NumberFormat`.

### 7. `src/store.js` — el corazón de la maqueta

Este es el archivo más importante para entender cómo funcionan los datos. Se lee en este orden:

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

7. **`setState(updater)`** — la única forma de cambiar el estado:
   - acepta una función `(actual) => nuevo` o un objeto;
   - si el resultado es **la misma referencia** que el estado actual, no hace nada (para no re-renderizar de más);
   - guarda en localStorage y ejecuta todos los listeners.

   La convención es devolver **objetos nuevos** (`{ ...prev, campo: valor }`), nunca mutar: React compara por referencia para decidir si re-renderiza.

8. **`subscribe(listener)`** — agrega la función al `Set` y devuelve otra función para quitarla. React la usa cuando el componente se desmonta.

9. **`resetState()`** — borra la clave de localStorage, vuelve a `createInitialState()` y notifica. Es lo que llama el botón de la portada.

10. **`useStore(selector)`** — conecta el store con React mediante `useSyncExternalStore`. Ese hook es la forma que tiene React de leer un estado que **vive fuera de React**; le pasás cómo suscribirse y cómo obtener la foto actual. Cuidado con el selector: si devuelve un objeto nuevo en cada llamada, React entra en un bucle de render; usá `useStore()` sin selector o `useStore((s) => s.ordenes.length)`.

11. **Evento `storage`** — al final del archivo. Si otra pestaña guarda, se relee el estado y se notifica. Es lo que permite demostrar consumidor y administrador en dos pestañas a la vez.

**Flujo completo de un cambio de estado:**

```text
Botón en un componente
   └─ llama a setState(updater)
        ├─ calcula el estado nuevo
        ├─ lo guarda en localStorage
        └─ notify() ──► cada listener
              └─ React re-renderiza los componentes que usan useStore()
```

### 8. `src/store.test.js` — cómo se prueba

- `createMemoryStorage()` es un localStorage falso, en un `Map`.
- `beforeEach` reemplaza el global con `vi.stubGlobal` y reimporta el módulo con `vi.resetModules()` + `import('./store.js')`, así cada test arranca limpio.
- Los tests cubren: estado inicial, persistencia, no notificar si nada cambió, JSON corrupto, versión vieja, reset y sincronización entre pestañas.
- Se escribieron **antes** que `store.js` (los 7 fallaron primero) y después pasaron. Ese es el ciclo rojo → verde.

### 9. `src/pages/Home.jsx` — la portada

Ejemplo completo de componente que usa el store:

- `const state = useStore()` lee todo el estado; cuando cambie, la portada se vuelve a dibujar.
- `import productosData from '../../data/productos.json'` importa el JSON (Vite lo convierte a objeto).
- `MOCKUPS.map(...)` recorre un array de configuración y devuelve una tarjeta por cada maqueta; cada `key` es obligatoria para que React identifique los elementos de una lista.
- `handleReset()` pide confirmación con `window.confirm` y llama a `resetState()`.

**Para mirar:** el `<Link to="/consumidor">` no recarga la página; el router cambia la ruta en el navegador.

### 10. `PlaceholderPage.jsx`, `ConsumerMockup.jsx`, `AdminMockup.jsx` y `NotFound.jsx`

`PlaceholderPage` es una plantilla que recibe **props** (`icon`, `title`, `intro`, `features`). Las dos páginas de maqueta solo definen la lista de funciones previstas (`FEATURES`) y se las pasan. Además muestra un resumen del salón leído del store, para comprobar que la base compartida está conectada.

`NotFound` es la página del `path="*"`.

## Glosario rápido

| Término | Significado en este proyecto |
| --- | --- |
| Estado | Objeto con todos los datos del local (mesas, mozos, órdenes). |
| Store | El módulo `src/store.js` que guarda ese estado y avisa cambios. |
| Suscriptor / listener | Función que se ejecuta cuando el estado cambia. |
| Reference / referencia | En React, dos objetos son "iguales" si son el mismo objeto en memoria. Por eso se copia en lugar de mutar. |
| Seed | Datos con los que arranca la app (`salon.json`). |
| Bundle | Los archivos finales que genera `npm run build` en `dist/`. |
| SPA | Single Page Application: una sola página HTML que React rellena según la ruta. |

## Ejercicios para practicar

1. Agregá un café al final de `data/productos.json` y abrí la portada: el contador de productos debe subir en uno.
2. Agregá una mesa nueva en `data/salon.json`, tocá "Reiniciar datos de la maqueta" y mirá cómo cambia el número de mesas.
3. Abrí DevTools → Application → Local Storage y observá la clave `sistema-cafeteria-demo:v1` antes y después de reiniciar.
4. Agregá una ruta nueva `/prueba` en `App.jsx` y su enlace en `TopMenu.jsx`.
5. Escribí un test nuevo en `src/store.test.js` que verifique que `setState` con la forma de objeto (no función) también funcione.
