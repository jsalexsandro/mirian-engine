import { createServer } from 'node:http'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { watch } from 'node:fs'
import { dirname, extname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
}

const PORT = Number(process.env.PORT ?? 8000)
const ROOT = fileURLToPath(new URL('./', import.meta.url))
const CONTENT = join(ROOT, 'content')

// A demo do jogo é um material de estudo: NÃO sobe por padrão. Habilite com
// `npm run serve:demo` (ou PORT=... node server.mjs --demo).
const DEMO = process.argv.includes('--demo') || process.env.MIRIAN_DEMO === '1'

// Live reload (browser): o servidor observa os artefatos servidos (build + os
// HTML/CSS do editor) e, quando mudam, notifica os clientes via SSE para
// recarregarem sozinhos. Desligue com MIRIAN_LIVE=0.
const LIVE = process.env.MIRIAN_LIVE !== '0'
const liveClients = new Set()

function sendReload() {
  for (const res of liveClients) {
    try {
      res.write('data: reload\n\n')
    } catch {
      liveClients.delete(res)
    }
  }
}

function setupWatcher() {
  if (!LIVE) return
  let pending = null
  function notify() {
    // debounce curto: agrupa picos de escrita do tsc/build
    if (pending) return
    pending = setTimeout(() => {
      pending = null
      sendReload()
    }, 80)
  }
  const targets = [join(ROOT, 'build')]
  for (const dir of targets) {
    try {
      watch(dir, { recursive: true }, notify)
    } catch {
      // build/ pode não existir ainda (primeiro `serve`); ignora
    }
  }
  // os assets-fonte (HTML/CSS) também disparam reload
  for (const f of ['editor/index.html', 'editor/styles.css']) {
    try {
      watch(join(ROOT, f), notify)
    } catch {
      // arquivo ausente (ex. antes do build) — ignora
    }
  }
}

let _watcher = null
function ensureWatcher() {
  if (_watcher) return
  setupWatcher()
  _watcher = true
}

const LIVE_RELOAD_SCRIPT =
  '<script>new EventSource("/__livereload").addEventListener("reload",function(){location.reload()});</script>'

function injectLiveReload(html) {
  if (!LIVE) return html
  if (html.includes('__livereload')) return html
  return html.replace('</head>', LIVE_RELOAD_SCRIPT + '</head>')
}

const SLUG_RX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const TEMPLATES = new Set(['platformer', 'empty'])

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(text)
}

function redirect(res, to) {
  res.writeHead(302, { Location: to })
  res.end()
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 2 ** 20) {
        reject(apiError('Corpo grande demais.', 413))
        req.destroy()
      }
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'))
      } catch {
        reject(apiError('JSON inválido no corpo.', 400))
      }
    })
    req.on('error', reject)
  })
}

function apiError(message, status) {
  const err = new Error(message)
  err.status = status
  return err
}

function relParts(rel) {
  const parts = rel.split('/').filter((p) => p !== '')
  if (parts.length === 0) throw apiError('Caminho vazio.', 400)
  for (const p of parts) {
    if (p === '..' || p === '.' || p.includes('\\') || p.includes(':')) {
      throw apiError(`Caminho inválido: ${rel}`, 400)
    }
  }
  return parts
}

function projectFile(slug, rel) {
  const base = join(CONTENT, slug)
  const file = join(base, ...relParts(rel))
  if (!file.startsWith(base + sep)) throw apiError('Caminho fora do projeto.', 400)
  return file
}

function assertSlug(slug) {
  if (typeof slug !== 'string' || slug.length === 0) throw apiError('Slug inválido.', 400)
  if (slug.length > 40 || !SLUG_RX.test(slug)) {
    throw apiError('Slug: minúsculas, números e hífens (ex.: meu-jogo).', 400)
  }
}

async function existsDir(path) {
  try {
    await readdir(path)
    return true
  } catch {
    return false
  }
}

async function readManifest(dir) {
  const raw = await readFile(join(dir, 'project.mirian.json'), 'utf8')
  return JSON.parse(raw)
}

/** Lista os arquivos do projeto: manifesto + entry + assets declarados. */
async function loadProject(slug) {
  const dir = join(CONTENT, slug)
  const manifest = await readManifest(dir)
  if (typeof manifest.slug !== 'string') throw apiError('Manifesto sem slug.', 400)
  const paths = new Set([
    'project.mirian.json',
    ...(typeof manifest.entry === 'string' ? [manifest.entry] : []),
    ...(Array.isArray(manifest.assets) ? manifest.assets.filter((a) => typeof a === 'string') : []),
  ])
  const files = []
  for (const p of paths) {
    try {
      files.push({ path: p, content: await readFile(join(dir, ...relParts(p)), 'utf8') })
    } catch {
      // arquivo declarado no manifesto, mas ainda ausente em disco
    }
  }
  files.sort((a, b) => a.path.localeCompare(b.path))
  return { manifest, files, updatedAt: manifest.updatedAt ?? null }
}

async function api(req, res, pathname) {
  const method = req.method ?? 'GET'
  const p = pathname.replace(/^\/api\//, '').replace(/\/+$/, '').split('/')

  // GET /api/projects — lista resumida
  if (method === 'GET' && p.length === 1 && p[0] === 'projects') {
    const entries = await readdir(CONTENT, { withFileTypes: true }).catch(() => [])
    const out = []
    for (const e of entries) {
      if (!e.isDirectory() || !SLUG_RX.test(e.name)) continue
      try {
        const m = await readManifest(join(CONTENT, e.name))
        out.push({
          slug: typeof m.slug === 'string' ? m.slug : e.name,
          name: typeof m.name === 'string' ? m.name : e.name,
          template: typeof m.template === 'string' && TEMPLATES.has(m.template) ? m.template : null,
          updatedAt: typeof m.updatedAt === 'string' ? m.updatedAt : null,
          assets: Array.isArray(m.assets) ? m.assets.filter((a) => typeof a === 'string') : [],
        })
      } catch {
        // pasta sem manifesto válido — ignora
      }
    }
    out.sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
    return sendJson(res, 200, out)
  }

  // POST /api/projects — cria pasta + árvore + manifesto
  if (method === 'POST' && p.length === 1 && p[0] === 'projects') {
    const body = await readBody(req)
    const slug = body.slug
    assertSlug(slug)
    const files = Array.isArray(body.files) ? body.files : []
    const dir = join(CONTENT, slug)
    if (await existsDir(dir)) throw apiError('Slug já em uso.', 409)
    const tree = []
    let manifestRaw = null
    for (const f of files) {
      if (f === null || typeof f !== 'object' || typeof f.path !== 'string' || typeof f.content !== 'string') {
        throw apiError('Arquivo inválido no corpo.', 400)
      }
      if (f.path === 'project.mirian.json') manifestRaw = f.content
      tree.push(f)
    }
    if (manifestRaw === null) throw apiError('Faltou project.mirian.json.', 400)
    let manifest
    try {
      manifest = JSON.parse(manifestRaw)
    } catch {
      throw apiError('Manifesto não é JSON válido.', 400)
    }
    if (manifest.slug !== slug) throw apiError('Slug não bate com o manifesto.', 400)
    if (typeof manifest.name !== 'string' || !manifest.name.trim()) throw apiError('Manifesto sem nome.', 400)
    await mkdir(dir, { recursive: true })
    for (const f of tree) {
      const file = projectFile(slug, f.path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, f.content)
    }
    return sendJson(res, 201, await loadProject(slug))
  }

  // GET/PUT/DELETE /api/projects/:slug
  if (method === 'GET' && p.length === 2 && p[0] === 'projects') {
    const slug = p[1]
    assertSlug(slug)
    if (!(await existsDir(join(CONTENT, slug)))) throw apiError('Projeto não encontrado.', 404)
    return sendJson(res, 200, await loadProject(slug))
  }
  if (method === 'PUT' && p.length === 2 && p[0] === 'projects') {
    const slug = p[1]
    assertSlug(slug)
    const dir = join(CONTENT, slug)
    if (!(await existsDir(dir))) throw apiError('Projeto não encontrado.', 404)
    const body = await readBody(req)
    const files = Array.isArray(body.files) ? body.files : []
    for (const f of files) {
      if (f === null || typeof f !== 'object' || typeof f.path !== 'string' || typeof f.content !== 'string') {
        throw apiError('Arquivo inválido no corpo.', 400)
      }
      const file = projectFile(slug, f.path)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, f.content)
    }
    return sendJson(res, 200, await loadProject(slug))
  }
  if (method === 'DELETE' && p.length === 2 && p[0] === 'projects') {
    const slug = p[1]
    assertSlug(slug)
    const dir = join(CONTENT, slug)
    if (!(await existsDir(dir))) throw apiError('Projeto não encontrado.', 404)
    await rm(dir, { recursive: true, force: true })
    return sendJson(res, 200, { ok: true })
  }

  // GET/PUT /api/projects/:slug/files/*path — granular (R2/R3)
  if (p.length >= 4 && p[0] === 'projects' && p[2] === 'files') {
    const slug = p[1]
    assertSlug(slug)
    const rel = p.slice(3).join('/')
    const dir = join(CONTENT, slug)
    if (!(await existsDir(dir))) throw apiError('Projeto não encontrado.', 404)
    if (method === 'GET') {
      const file = projectFile(slug, rel)
      let content
      try {
        content = await readFile(file, 'utf8')
      } catch {
        throw apiError('Arquivo não encontrado.', 404)
      }
      return sendJson(res, 200, { path: rel, content })
    }
    if (method === 'PUT') {
      const body = await readBody(req)
      if (typeof body.content !== 'string') throw apiError('Sem conteúdo no corpo.', 400)
      const file = projectFile(slug, rel)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, body.content)
      return sendJson(res, 200, { path: rel, content: body.content })
    }
  }

  sendText(res, 404, 'nao encontrado')
}

async function handleApi(req, res, pathname) {
  try {
    await api(req, res, pathname)
  } catch (err) {
    const status = err !== null && typeof err === 'object' && 'status' in err ? err.status : 500
    if (status >= 500) console.error(err)
    const message = err instanceof Error ? err.message : 'erro interno'
    sendJson(res, status, { error: message })
  }
}

const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
    let rel = pathname.replace(/^\/+/, '')

    // Live reload via SSE: mantém a conexão aberta e empurra `data: reload`.
    if (rel === '__livereload') {
      ensureWatcher()
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      res.write(': connected\n\n')
      liveClients.add(res)
      req.on('close', () => liveClients.delete(res))
      return
    }

    if (rel.startsWith('api/') || rel === 'api') {
      await handleApi(req, res, pathname)
      return
    }

    // localhost é do GameEditor: a raiz abre o estúdio
    if (rel === '' || rel === 'index.html' || rel === 'editor' || rel === 'editor/index.html') {
      rel = 'editor/index.html'
    } else if (rel === 'editor/styles.css') {
      rel = 'editor/styles.css'
    } else if (rel === 'demo') {
      if (!DEMO) throw new Error('ENOENT')
      return redirect(res, '/demo/')
    } else if (rel.startsWith('demo/')) {
      if (!DEMO) throw new Error('ENOENT')
      rel = rel === 'demo/index.html' ? 'demo/index.html' : join('build/demo', rel.slice('demo/'.length))
    } else if (rel.startsWith('src/')) {
      rel = join('build', rel)
    } else if (rel.startsWith('editor/')) {
      rel = join('build', rel)
    } else {
      throw new Error('ENOENT')
    }

    const data = await readFile(join(ROOT, rel))
    const type = MIME[extname(rel).toLowerCase()] ?? 'application/octet-stream'
    const body = type === 'text/html; charset=utf-8' ? injectLiveReload(data.toString('utf8')) : data
    res.writeHead(200, { 'Content-Type': type })
    res.end(body)
  } catch (err) {
    if (err instanceof Error && err.message === 'ENOENT') {
      sendText(res, 404, 'nao encontrado')
    } else {
      console.error(err)
      sendText(res, 500, 'erro interno')
    }
  }
})

server.listen(PORT, '127.0.0.1', () => {
  const demo = DEMO ? ` · demo (estudo) http://localhost:${PORT}/demo/` : ''
  const live = LIVE ? ' · live reload on' : ''
  console.log(`Mirian GameEditor: http://localhost:${PORT}${demo}${live}`)
  ensureWatcher()
})