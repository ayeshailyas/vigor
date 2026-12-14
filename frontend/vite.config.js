import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// `npm run dev -- --host` also serves the app at this computer's network address,
// for testing on a phone. The backend only restores logins from addresses it
// knows, so the app's own requests are passed on as coming from localhost.
// Requests from any other site keep their origin and are still refused.
function useLocalOrigin(proxyRequest, request) {
  const { origin, host } = request.headers
  if (origin === `http://${host}` && !host.startsWith('localhost')) proxyRequest.setHeader('origin', 'http://localhost:5173')
}

export default defineConfig(({ mode }) => {
  const { VITE_API_URL = 'http://127.0.0.1:8000' } = loadEnv(mode, import.meta.dirname)

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Serve the API from the same site as the app, as vercel.json does in production.
      proxy: {
        '/api': {
          target: VITE_API_URL,
          changeOrigin: true,
          configure: (proxy) => proxy.on('proxyReq', useLocalOrigin),
        },
      },
    },
  }
})
