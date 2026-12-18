import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // During development, send every /api request to the Express server.
    // The browser only talks to one origin (localhost:5173), so no CORS problems.
    proxy: { '/api': 'http://localhost:4000' },
  },
})
