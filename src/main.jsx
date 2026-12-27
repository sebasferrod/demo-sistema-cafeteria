/**
 * main.jsx — punto de entrada de la aplicación React.
 *
 * Qué hace:
 *   1. Busca el `<div id="root">` que dejó `index.html`.
 *   2. Monta dentro la aplicación `<App />`.
 *   3. La envuelve con `<HashRouter>`: el router guarda la ruta en el hash
 *      de la URL (`/#/consumidor`, `/#/administrador`). Así se puede publicar
 *      en GitHub Pages sin configurar redirecciones del servidor.
 *   4. Importa los estilos globales (CSS).
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { applyTheme, getInitialTheme } from './lib/theme.js'
import '../styles/global.css'
// Estilos compartidos de la cuenta/orden (consumidor y administrador).
import '../styles/orders.css'

// Aplicamos el tema antes de montar React para evitar un parpadeo claro→oscuro.
applyTheme(getInitialTheme())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
