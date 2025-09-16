import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// import spa from 'vite-plugin-spa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Split React core
          react: ['react', 'react-dom', 'react-router-dom'],
          // Realtime/socket
          socket: ['socket.io-client'],
          // HTTP utils
          axios: ['axios'],
          // Game/graphics heavy lib
          phaser: ['phaser'],
        },
      },
    },
  },
  // base: './',
})

