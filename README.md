# Sistema de Cafetería — Maqueta

Maqueta demostrativa de un sistema de gestión para **cafeterías, bares y restaurantes**, pensada para mostrar el proyecto a potenciales clientes desde un sitio estático publicado en **GitHub Pages**.

No tiene servidor ni base de datos: los datos del visitante se guardan en el **localStorage** de su navegador y el catálogo de productos está **hardcodeado en un JSON**.

> El proyecto real (backend, base de datos en la nube, Mercado Pago, modo offline) está descrito en [`docs/features-proyecto-real.md`](docs/features-proyecto-real.md).
> Las decisiones propias de la maqueta están en [`docs/decisiones-maqueta.md`](docs/decisiones-maqueta.md).

## Estado de avance

| Entregable | Estado |
| --- | --- |
| Base compartida: portada, menú superior, estilos, store, catálogo, docs y guía | ✅ Listo |
| Maqueta del cliente consumidor: menú, carrito, pedido, edición, cuenta y pago simulado | ✅ Listo |
| Maqueta del cliente administrador (núcleo: mapa, cola, panel y cobro) | ✅ Listo |
| Extras del administrador: mesas esclavas, edición del mapa, agregar pedidos, cancelaciones y descuentos | ✅ Listo |
| Modo oscuro para toda la web (sigue al sistema, con botón en el menú superior) | ✅ Listo |

## Cómo correrla

Requisitos: Node.js 20 o superior (probado con Node 24) y npm.

```bash
npm install       # instala las dependencias
npm run dev       # servidor de desarrollo con recarga automática
npm test          # corre los tests unitarios (Vitest)
npm run build     # genera la versión estática en dist/
npm run preview   # sirve dist/ localmente para probar el build
```

La app queda en `http://localhost:5173`. Las rutas usan hash (`/#/consumidor`, `/#/administrador`), así que funcionan directamente en un sitio estático.

## Rutas

| Ruta | Página |
| --- | --- |
| `/#/` | Portada con los enlaces a las dos maquetas |
| `/#/consumidor` | Selector de mesa; después abre la maqueta del cliente |
| `/#/consumidor?mesa=3` | Maqueta del cliente para la mesa 3 (equivale al QR de la mesa) |
| `/#/administrador` | Maqueta del cliente administrador: mapa de mesas (con botón "Editar mapa"), cola de pedidos y panel de la orden |

## Estructura del proyecto

```text
├─ anteproyecto.md              Documento original de la idea de proyecto
├─ index.html                   Página que carga Vite; contiene el <div id="root">
├─ vite.config.js               Configuración de Vite (base relativa para GitHub Pages)
├─ vitest.config.js             Configuración de los tests
├─ data/
│  ├─ productos.json            Catálogo hardcodeado de productos
│  └─ salon.json                Mesas y mozos del local
├─ styles/
│  ├─ global.css                Variables de diseño, layout, menú, portada, botones
│  ├─ orders.css                Estilos de orden y badges (consumidor y administrador)
│  ├─ consumer.css              Estilos de la maqueta del cliente consumidor
│  └─ admin.css                 Estilos de la maqueta del cliente administrador
├─ src/
│  ├─ main.jsx                  Punto de entrada: monta React con HashRouter
│  ├─ App.jsx                   Tabla de rutas
│  ├─ orders.js                 Reglas de negocio de órdenes (lógica pura)
│  ├─ orders.test.js            Tests del modelo de órdenes
│  ├─ store.js                  Capa de estado: localStorage, acciones de órdenes y hook
│  ├─ store.test.js             Tests del store y de sus acciones
│  ├─ lib/
│  │  ├─ format.js              Formato de precios, hora y tiempo transcurrido
│  │  ├─ format.test.js         Tests de las utilidades de formato
│  │  ├─ theme.js               Tema claro/oscuro: preferencia, guardado y aplicación
│  │  ├─ theme.test.js          Tests de la lógica del tema
│  │  ├─ useTheme.js            Hook del tema (estado + botón del menú)
│  │  └─ useNow.js              Hook que actualiza la hora cada segundo
│  ├─ components/
│  │  ├─ Layout.jsx             Menú superior + contenido + pie
│  │  ├─ TopMenu.jsx            Marca, enlaces a las dos maquetas y botón de tema
│  │  ├─ consumer/
│  │  │  ├─ ConsumerApp.jsx     Orquesta la mesa: cuenta, menú, carrito y pago
│  │  │  ├─ TablePicker.jsx     Selector de mesa (simula el QR de cada mesa)
│  │  │  ├─ Catalog.jsx         Menú por categorías
│  │  │  ├─ Cart.jsx            Carrito y botón "Enviar pedido"
│  │  │  ├─ OrderSummary.jsx    Cuenta de la mesa: estados, edición y acciones
│  │  │  └─ PaymentSimulation.jsx  Modal de pago simulado (Mercado Pago)
│  │  └─ admin/
│  │     ├─ TableMap.jsx        Mapa de mesas con colores por estado y leyenda
│  │     ├─ TableEditor.jsx     Editor del mapa: agregar, editar y eliminar mesas
│  │     ├─ CloseButton.jsx     Cierre de los paneles: "Volver al mapa" en escritorio, ✕ en celular
│  │     ├─ OrdersQueue.jsx     Cola de pedidos pendientes por antigüedad
│  │     ├─ OrderPanel.jsx      Panel de la orden: preparar, despachar, cancelar, agregar, unir y cobrar
│  │     └─ AddItemsForm.jsx    Formulario del mostrador para agregar pedidos a la orden
│  └─ pages/
│     ├─ Home.jsx               Portada
│     ├─ ConsumerMockup.jsx     Cliente consumidor: mesa por URL ("?mesa=N")
│     ├─ ConsumerMockup.test.jsx  Smoke tests de render de la página
│     ├─ AdminMockup.jsx        Cliente administrador: orquesta mapa, cola y panel
│     ├─ AdminMockup.test.jsx   Smoke tests de render del administrador y su panel
│     └─ NotFound.jsx           Página 404
├─ docs/
│  ├─ features-proyecto-real.md Features que se implementan en el proyecto real
│  ├─ decisiones-maqueta.md     Decisiones específicas de la maqueta
│  └─ guia-lectura-codigo.md    Guía didáctica de lectura del código
├─ odd/tasks/maqueta-base.md    Feature document del primer entregable (ODD)
├─ odd/tasks/maqueta-admin.md   Feature document del entregable del administrador (ODD)
├─ odd/tasks/maqueta-admin-extras.md  Feature document de los extras del administrador (ODD)
└─ public/favicon.svg           Ícono ☕
```

## Cómo publicarla en GitHub Pages

La configuración ya está preparada (`base: './'` en `vite.config.js` y `HashRouter`), así que no hace falta tocar rutas. Pasos:

1. Crear el repositorio en GitHub y subir el proyecto:

   ```bash
   git init -b main
   git add .
   git commit -m "chore: base de la maqueta del sistema de cafetería"
   git remote add origin https://github.com/<usuario>/<repo>.git
   git push -u origin main
   ```

2. En el repositorio: **Settings → Pages → Source: GitHub Actions**.
3. Agregar el workflow `.github/workflows/deploy.yml` que hace `npm ci`, `npm test`, `npm run build` y publica `dist/`:

   ```yaml
   name: Deploy to GitHub Pages

   on:
     push:
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read
     pages: write
     id-token: write

   concurrency:
     group: pages
     cancel-in-progress: true

   jobs:
     build:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: 24
             cache: npm
         - run: npm ci
         - run: npm test
         - run: npm run build
         - uses: actions/upload-pages-artifact@v3
           with:
             path: dist

     deploy:
       needs: build
       environment:
         name: github-pages
         url: ${{ steps.deployment.outputs.page_url }}
       runs-on: ubuntu-latest
       steps:
         - id: deployment
           uses: actions/deploy-pages@v4
   ```

4. Cada push a `main` vuelve a publicar la maqueta. La URL queda como `https://<usuario>.github.io/<repo>/`.

## Documentación

- [`docs/features-proyecto-real.md`](docs/features-proyecto-real.md) — qué se va a implementar en el proyecto real y qué de eso se muestra en la maqueta.
- [`docs/decisiones-maqueta.md`](docs/decisiones-maqueta.md) — decisiones técnicas propias de la maqueta (localStorage, JSON, rutas por hash, etc.).
- [`docs/guia-lectura-codigo.md`](docs/guia-lectura-codigo.md) — guía didáctica para leer el código implementado.
