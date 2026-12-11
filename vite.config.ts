import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/bff': {
        target: 'http://localhost:8084',
        changeOrigin: true,
      },
    },
  },
})
