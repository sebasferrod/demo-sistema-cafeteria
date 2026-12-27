import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuración de Vite.
// `base: './'` genera rutas relativas en el build: la maqueta funciona en
// GitHub Pages tanto en la raíz del dominio como en una subcarpeta
// (https://usuario.github.io/nombre-del-repo/). Por eso no hace falta fijar
// el nombre del repositorio acá.
export default defineConfig({
  base: './',
  plugins: [react()],
})
