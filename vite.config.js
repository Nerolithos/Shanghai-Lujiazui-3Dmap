import { localFlights } from './src/local-flights.mjs'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

// Keep originals unchanged. The static host does not need content-encoding rules:
// we inspect the bytes and decompress locally, never serve the .blend in dist/.
function geography() {
  const files = new Map()
  const encode = (fileName, name) => {
    if (!files.has(fileName)) files.set(fileName, gzipSync(readFileSync(new URL('./assets/' + name, import.meta.url)), { level: 7 }))
    return files.get(fileName)
  }
  const source = { 'map/blocks.bin': 'Lujiazui.glb', 'map/atlas.bin': 'provenance.json' }
  return {
    name: 'lujiazui-geography',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0].replace(/^\//, '')
        if (!Object.hasOwn(source, path)) return next()
        const data = encode(path, source[path])
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': data.length })
        res.end(data)
      })
    },
    generateBundle() {
      for (const [fileName, file] of Object.entries(source)) {
        this.emitFile({ type: 'asset', fileName, source: encode(fileName, file) })
      }
    }
  }
}
export default defineConfig({
  base: './', plugins: [geography(),localFlights()], publicDir: false,
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 950 }
})
