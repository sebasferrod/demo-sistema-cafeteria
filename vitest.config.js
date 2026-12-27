import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Configuración de Vitest (tests unitarios de la lógica, sin navegador).
// El plugin de React se incluye para poder testear componentes más adelante;
// por ahora los tests solo cubren la capa de estado (src/store.js) en Node.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}'],
  },
})
