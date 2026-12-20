import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // Send /api requests to Express during development.
    proxy: { '/api': 'http://localhost:4000' },
  },
})
