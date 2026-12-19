import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { api } from './server/api.mjs'

export default defineConfig({
  server: { watch: { ignored: ['**/.amplify/**', '**/.amplify.staging-*/**', '**/.venv-s3-test/**'] } },
  plugins: [react(), tailwindcss(), {
    name: 'openfamily-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/api/')) return api(req, res)
        next()
      })
    },
  }],
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(process.env.AMPLIFY_BACKEND_URL ?? ''),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? ''),
  },
})
