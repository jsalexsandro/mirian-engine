import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
}

const PORT = Number(process.env.PORT ?? 8000)
const BUILD = new URL('./', import.meta.url).pathname.replace(/^\//, '')

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost')
    let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '')
    if (rel === '' || rel === 'index.html') {
      rel = 'demo/index.html'
    } else if (rel.startsWith('src/')) {
      rel = join('build', rel)
    } else {
      rel = join('build/demo', rel)
    }
    const data = await readFile(join(BUILD, rel))
    const type = MIME[extname(rel).toLowerCase()] ?? 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': type })
    res.end(data)
  } catch (err) {
    const code =
      err !== null && typeof err === 'object' && 'code' in err
        ? err.code
        : undefined
    if (code === 'ENOENT') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('nao encontrado')
    } else {
      console.error(err)
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('erro interno')
    }
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Mirian demo: http://localhost:${PORT}`)
})