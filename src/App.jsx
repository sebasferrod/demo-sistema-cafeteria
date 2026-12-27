/**
 * App.jsx — tabla de rutas de la maqueta.
 *
 * Todas las páginas comparten `<Layout />` (menú superior + pie), que se
 * dibuja una sola vez y dentro muestra la página activa con <Outlet />.
 *
 * Rutas:
 *   /                → portada con los enlaces a las dos maquetas
 *   /consumidor      → maqueta del cliente (menú por mesa, pedidos, cuenta)
 *   /administrador   → maqueta del cliente administrador (mapa de mesas, cola)
 *   *                → página de "no encontrada"
 */
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import ConsumerMockup from './pages/ConsumerMockup.jsx'
import AdminMockup from './pages/AdminMockup.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      {/* El Layout envuelve a todas las rutas hijas. */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/consumidor" element={<ConsumerMockup />} />
        <Route path="/administrador" element={<AdminMockup />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
