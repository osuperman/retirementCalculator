import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { handleChatRequest } from './server/chatHandler.mjs'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    // Root ('/') by default, which is correct for Cloudflare Pages (site served
    // at the domain root, so the browser's `${BASE_URL}api/chat` resolves to the
    // same-origin /api/chat Pages Function). The GitHub Pages workflow sets
    // VITE_BASE=/retirementCalculator/ to keep that project-path deploy working.
    base: env.VITE_BASE || '/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'saved-page-redirect',
        apply: 'build',
        transformIndexHtml() {
          if (!env.VITE_SITE_URL) return []
          const site = new URL(env.VITE_SITE_URL)
          if (site.protocol !== 'https:' || site.pathname !== (env.VITE_BASE || '/') ||
              site.search || site.hash || !site.pathname.endsWith('/')) {
            throw new Error('VITE_SITE_URL must be an HTTPS site matching the build base')
          }
          // Browsers can block module scripts entirely when opening a saved file.
          return [{
            tag: 'script',
            injectTo: 'head-prepend',
            children: `if (location.protocol === "file:") location.replace(${JSON.stringify(site.href)})`,
          }]
        },
      },
      {
        name: 'retirement-chat-api',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const pathname = req.url?.split('?')[0] || ''
            if (
              pathname !== '/api/chat' &&
              pathname !== '/retirementCalculator/api/chat'
            ) {
              next()
              return
            }
            handleChatRequest(req, res, {
              provider: env.LLM_PROVIDER || 'openai',
              openaiApiKey: env.OPENAI_API_KEY,
              openaiModel: env.OPENAI_MODEL || 'gpt-5.4-mini',
            })
          })
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
  }
})
