import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    // During `npm run dev`, forward requests starting with /api to the
    // Express server. The browser only ever talks to Vite (port 5173), so
    // the API counts as the same origin and no CORS setup is needed.
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
