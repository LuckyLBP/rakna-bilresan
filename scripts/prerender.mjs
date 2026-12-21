import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { sitemap } from './seo.js'

// Build the same React tree for Node. Leaflet stays behind a client-only lazy boundary.
await build({
  configFile: false,
  publicDir: false,
  plugins: [react()],
  build: { ssr: 'scripts/render.jsx', outDir: 'node_modules/.vite/renderer', emptyOutDir: true },
})
const { renderPages } = await import('../node_modules/.vite/renderer/render.js')
const template = await readFile('dist/index.html', 'utf8')
for (const { path, metadata, body } of renderPages()) {
  const file = 'dist' + (path === '/' ? '/index' : path) + '.html'
  await mkdir(dirname(file), { recursive: true })
  const html = template.replace('<!--PAGE_HEAD-->', () => metadata).replace('<!--PRERENDER-->', () => body)
  await writeFile(file, html)
}
await writeFile('dist/sitemap.xml', sitemap)
