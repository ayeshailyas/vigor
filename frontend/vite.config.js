import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { VITE_API_URL = 'http://127.0.0.1:8000' } = loadEnv(mode, import.meta.dirname)

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Serve the API from the same site as the app, as vercel.json does in production.
      proxy: {
        '/api': { target: VITE_API_URL, changeOrigin: true },
      },
    },
  }
})
