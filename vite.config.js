import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { findPage } from './src/content/pages.js'
import { head, sitemap } from './scripts/seo.js'

async function localReports(server) {
  const { localStore, reportsHandler } = await import('./server/reports.js')
  server.middlewares.use('/api/prices', reportsHandler(localStore()))
}

export default defineConfig({
  appType: 'mpa',
  plugins: [
    react(),
    {
      name: 'local-pages',
      apply: 'serve',
      configurePreviewServer: localReports,
      async configureServer(server) {
        await localReports(server)
        server.middlewares.use((req, res, next) => {
          const path = req.url.split('?')[0]
          if (path === '/sitemap.xml') {
            res.setHeader('Content-Type', 'application/xml')
            return res.end(sitemap)
          }
          if (findPage(path)) req.url = '/index.html'
          next()
        })
      },
      transformIndexHtml(html, ctx) {
        const path = ctx.originalUrl?.split('?')[0] || '/'
        return html.replace('<!--PAGE_HEAD-->', head(findPage(path) ?? findPage('/')))
      },
    },
  ],
})
