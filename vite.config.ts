import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { '/api': 'http://localhost:8787' },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    // The lazy three.js globe chunk is inherently ~250 kB gz; it never blocks first paint.
    chunkSizeWarningLimit: 1000,
  },
})
