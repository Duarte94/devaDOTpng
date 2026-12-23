#!/usr/bin/env node
import { createServer } from 'http'
import { createHash } from 'crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, utimesSync, writeFileSync } from 'fs'
import { basename, extname, join, relative, resolve, sep } from 'path'
import { fileURLToPath } from 'url'
import { spawn } from 'child_process'
import sharp from 'sharp'

const __dirname = join(fileURLToPath(import.meta.url), '..')
const ROOT = resolve(__dirname, '..')
const SRC_DIR = join(ROOT, 'artworks-src')
const MANIFEST_PATH = join(SRC_DIR, 'manifest.json')
const TAGS_PATH = join(ROOT, 'src', 'api', 'data', 'tags.json')
const WAITLIST_PATH = join(ROOT, 'src', 'api', 'data', 'waitlist.json')
const GENERATED_PATH = join(ROOT, 'src', 'api', 'artworks.generated.json')
const UI_DIR = join(__dirname, 'tagger')
const CACHE_DIR = join(ROOT, 'scripts', '.cache', 'tagger')
const UPLOAD_SCRIPT = join(__dirname, 'upload-artworks.mjs')
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.tiff'])
const PUBLISH_PATHS = [
  'src/api/artworks.generated.json',
  'src/api/data/tags.json',
  'src/api/data/waitlist.json',
]
const WAITLIST_STATUSES = new Set(['open', 'closed', 'waitlist'])
const ENTRY_STATUSES = new Set(['waiting', 'accepted', 'ongoing', 'finished', 'refunded', 'cancelled'])

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function loadDotEnv() {
  const envPath = join(ROOT, '.env')
  if (!existsSync(envPath)) return {}
  const out = {}
  for (const line of readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[key] = value
  }
  return out
}

const env = { ...loadDotEnv(), ...process.env }
const r2Configured = Boolean(
  env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY,
)

function toPosix(value) {
  return value.split(sep).join('/')
}

function readJson(filePath, fallback) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf-8'))
  } catch {
    return fallback
  }
}

function defaultTitle(file) {
  return basename(file, extname(file))
}

function formatDateLocal(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isDateString(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function normalizeKind(value) {
  return value === 'fanart' ? 'fanart' : 'gallery'
}

function normalizeSourceUrl(raw) {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed) return ''
  if (trimmed.length > 1000) throw new HttpError(400, 'El link de la publicación es demasiado largo.')
  let candidate = trimmed
  if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) candidate = `https://${candidate}`
  let url
  try {
    url = new URL(candidate)
  } catch {
    throw new HttpError(400, 'El link de la publicación no es una URL válida.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new HttpError(400, 'El link debe empezar con http:// o https://.')
  }
  return url.toString()
}

function loadManifestMap() {
  const raw = readJson(MANIFEST_PATH, [])
  const map = new Map()
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (entry && typeof entry.file === 'string') {
        map.set(toPosix(entry.file), entry)
      }
    }
  }
  return map
}

function writeManifestMap(map) {
  const entries = Array.from(map.values()).sort((a, b) => a.file.localeCompare(b.file))
  mkdirSync(SRC_DIR, { recursive: true })
  writeFileSync(MANIFEST_PATH, JSON.stringify(entries, null, 2) + '\n', 'utf-8')
}

function scanImages(dir) {
  if (!existsSync(dir)) return []
  const files = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      files.push(...scanImages(full))
    } else if (IMAGE_EXTS.has(extname(entry).toLowerCase())) {
      files.push(full)
    }
  }
  return files
}

function listArtworkFiles() {
  return scanImages(SRC_DIR).map((full) => toPosix(relative(SRC_DIR, full))).sort()
}

function safeResolve(rel) {
  const normalized = String(rel ?? '').replace(/\\/g, '/')
  if (!normalized || normalized.includes('..') || normalized.startsWith('/')) return null
  const full = resolve(SRC_DIR, normalized)
  const relCheck = relative(SRC_DIR, full)
  if (!relCheck || relCheck.startsWith('..') || relCheck.includes(':')) return null
  return full
}

function loadTags() {
  const raw = readJson(TAGS_PATH, [])
  if (!Array.isArray(raw)) return []
  return raw.filter((tag) => tag && typeof tag.id === 'string' && typeof tag.label === 'string')
}

function normalizeWaitlist(raw) {
  const data = raw && typeof raw === 'object' ? raw : {}
  const status = WAITLIST_STATUSES.has(data.status) ? data.status : 'open'
  const toCount = (value) => {
    const num = Number(value)
    return Number.isFinite(num) && num >= 0 ? Math.min(9999, Math.floor(num)) : 0
  }
  const entries = []
  if (Array.isArray(data.entries)) {
    for (const entry of data.entries) {
      if (typeof entry === 'string') {
        entries.push({ name: entry.trim().slice(0, 80), status: 'waiting' })
      } else if (entry && typeof entry === 'object') {
        const statusValue = String(entry.status ?? '').toLowerCase()
        entries.push({
          name: String(entry.name ?? '').trim().slice(0, 80),
          status: ENTRY_STATUSES.has(statusValue) ? statusValue : 'waiting',
        })
      }
    }
  }
  return { status, slots: toCount(data.slots), total: toCount(data.total), entries }
}

function loadWaitlist() {
  return normalizeWaitlist(readJson(WAITLIST_PATH, { status: 'open', slots: 0, total: 0, entries: [] }))
}

function saveWaitlist(body) {
  const data = normalizeWaitlist(body)
  writeFileSync(WAITLIST_PATH, JSON.stringify(data, null, 2) + '\n', 'utf-8')
  return { ok: true, waitlist: data }
}

function getState() {
  const manifest = loadManifestMap()
  const files = listArtworkFiles().map((file) => {
    const entry = manifest.get(file) || {}
    const fileDate = formatDateLocal(statSync(join(SRC_DIR, file)).mtime)
    const kind =
      entry.kind === 'gallery'
        ? 'gallery'
        : entry.kind === 'fanart' || entry.username
          ? 'fanart'
          : 'gallery'
    return {
      file,
      kind,
      title: typeof entry.title === 'string' && entry.title ? entry.title : defaultTitle(file),
      tags: Array.isArray(entry.tags) ? entry.tags.filter((tag) => typeof tag === 'string') : [],
      username: typeof entry.username === 'string' ? entry.username : '',
      sourceUrl: typeof entry.sourceUrl === 'string' ? entry.sourceUrl : '',
      date: isDateString(entry.date) ? entry.date : fileDate,
    }
  })
  let generatedCount = 0
  const generated = readJson(GENERATED_PATH, [])
  if (Array.isArray(generated)) generatedCount = generated.length
  return {
    files,
    tags: loadTags(),
    waitlist: loadWaitlist(),
    r2Configured,
    generatedCount,
  }
}

function saveArtwork(body) {
  const file = String(body?.file ?? '')
  if (!listArtworkFiles().includes(file)) {
    throw new HttpError(404, 'La obra ya no existe en artworks-src/.')
  }
  const title = String(body?.title ?? '').trim()
  const kind = normalizeKind(body?.kind)
  const username = kind === 'fanart' ? String(body?.username ?? '').trim() : ''
  const sourceUrl = kind === 'fanart' ? normalizeSourceUrl(body?.sourceUrl ?? '') : ''
  const tags = Array.from(
    new Set(
      (Array.isArray(body?.tags) ? body.tags : [])
        .map((tag) => String(tag).trim())
        .filter(Boolean),
    ),
  )

  const manifest = loadManifestMap()
  const existing = manifest.get(file)
  const fileDate = formatDateLocal(statSync(safeResolve(file)).mtime)
  const date = isDateString(body?.date)
    ? body.date
    : isDateString(existing?.date)
      ? existing.date
      : fileDate
  const entry = { file }
  if (kind === 'fanart') entry.kind = 'fanart'
  if (title && title !== defaultTitle(file)) entry.title = title
  if (tags.length) entry.tags = tags
  if (username) entry.username = username
  if (sourceUrl) entry.sourceUrl = sourceUrl
  entry.date = date

  if (Object.keys(entry).length === 1) manifest.delete(file)
  else manifest.set(file, entry)
  writeManifestMap(manifest)
  return { ok: true, entry: Object.keys(entry).length === 1 ? null : entry }
}

function tagIdFromLabel(label) {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function addTag(body) {
  const label = String(body?.label ?? '').trim().replace(/\s+/g, ' ')
  if (!label) throw new HttpError(400, 'El tag no puede estar vacío.')
  if (label.length > 40) throw new HttpError(400, 'El tag es demasiado largo (máximo 40).')
  const id = tagIdFromLabel(label)
  if (!id) throw new HttpError(400, 'Ese nombre de tag no es válido.')

  const catalog = loadTags()
  const existing =
    catalog.find((tag) => tag.id === id) ||
    catalog.find((tag) => tag.label.toLowerCase() === label.toLowerCase())
  if (existing) return { tag: existing, tags: catalog, existed: true }

  const tag = { id, label }
  catalog.push(tag)
  writeFileSync(TAGS_PATH, JSON.stringify(catalog, null, 2) + '\n', 'utf-8')
  return { tag, tags: catalog, existed: false }
}

async function previewBuffer(fullPath, width) {
  mkdirSync(CACHE_DIR, { recursive: true })
  const stat = statSync(fullPath)
  const hash = createHash('sha1')
    .update(`${fullPath}|${stat.size}|${stat.mtimeMs}|${width}`)
    .digest('hex')
  const cachePath = join(CACHE_DIR, `${hash}.webp`)
  if (existsSync(cachePath)) return readFileSync(cachePath)
  const buffer = await sharp(fullPath)
    .rotate()
    .resize(width, width, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer()
  writeFileSync(cachePath, buffer)
  return buffer
}

function importFile(name, buffer, lastModified, kind = 'gallery') {
  mkdirSync(SRC_DIR, { recursive: true })
  const unsafeChars = '<>:"|?*'
  let safeName = basename(String(name ?? '').replace(/\\/g, '/'))
    .split('')
    .filter((ch) => ch.charCodeAt(0) >= 32 && !unsafeChars.includes(ch))
    .join('')
    .trim()
  if (!safeName) safeName = 'artwork'
  const rawExt = extname(safeName)
  const ext = rawExt.toLowerCase()
  if (!IMAGE_EXTS.has(ext)) {
    throw new HttpError(400, `Formato no soportado: ${rawExt || 'sin extensión'}. Usá PNG, JPG, WebP, AVIF o TIFF.`)
  }
  const stem = safeName.slice(0, -rawExt.length) || 'artwork'
  let candidate = `${stem}${rawExt}`
  let counter = 2
  while (existsSync(join(SRC_DIR, candidate))) {
    candidate = `${stem}-${counter}${rawExt}`
    counter++
  }
  if (!buffer || buffer.length === 0) throw new HttpError(400, 'El archivo está vacío.')
  const target = join(SRC_DIR, candidate)
  writeFileSync(target, buffer)
  if (Number.isFinite(lastModified) && lastModified > 0) {
    try {
      const when = new Date(lastModified)
      utimesSync(target, when, when)
    } catch {
      // Keeping the current mtime is fine; the date can still be edited in the GUI.
    }
  }
  if (kind === 'fanart') {
    const manifest = loadManifestMap()
    manifest.set(candidate, {
      file: candidate,
      kind: 'fanart',
      date: formatDateLocal(statSync(target).mtime),
    })
    writeManifestMap(manifest)
  }
  return candidate
}

function runUpload() {
  return new Promise((resolvePromise) => {
    if (!r2Configured) {
      resolvePromise({
        ok: false,
        code: 1,
        output: 'Faltan credenciales de R2 en .env (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY).',
      })
      return
    }
    const child = spawn(process.execPath, [UPLOAD_SCRIPT], {
      cwd: ROOT,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = ''
    child.stdout.on('data', (chunk) => { output += chunk.toString() })
    child.stderr.on('data', (chunk) => { output += chunk.toString() })
    child.on('error', (err) => {
      resolvePromise({ ok: false, code: 1, output: `${output}\n${err.message}`.trim() })
    })
    child.on('close', (code) => {
      let generatedCount = null
      const generated = readJson(GENERATED_PATH, null)
      if (Array.isArray(generated)) generatedCount = generated.length
      resolvePromise({ ok: code === 0, code: code ?? 1, output: output.trim(), generatedCount })
    })
  })
}

function runGit(args) {
  return new Promise((resolvePromise) => {
    const child = spawn('git', args, {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    let output = ''
    child.stdout.on('data', (chunk) => { output += chunk.toString() })
    child.stderr.on('data', (chunk) => { output += chunk.toString() })
    child.on('error', (err) => {
      resolvePromise({ ok: false, code: 1, output: err.message })
    })
    child.on('close', (code) => {
      resolvePromise({ ok: code === 0, code: code ?? 1, output: output.trimEnd() })
    })
  })
}

async function getGitStatus() {
  const status = await runGit(['status', '--porcelain', '--', ...PUBLISH_PATHS])
  if (!status.ok) {
    return { hasChanges: false, files: [], branch: null, error: status.output || 'No se pudo consultar git.' }
  }
  const branchResult = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'])
  const branch = branchResult.ok ? branchResult.output : null
  const files = status.output
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.slice(3).trim())
    .filter((file) => PUBLISH_PATHS.includes(file))
  return { hasChanges: files.length > 0, files, branch, error: null }
}

async function publishChanges() {
  const status = await getGitStatus()
  if (status.error) return { ok: false, code: 1, output: status.error }
  if (!status.hasChanges) {
    return { ok: true, code: 0, output: 'No hay cambios para publicar.', nothingToPublish: true }
  }
  if (status.branch !== 'main') {
    return {
      ok: false,
      code: 1,
      output: `Estás en la rama "${status.branch ?? 'desconocida'}". Los cambios se publican desde main.`,
    }
  }

  const outputs = []
  const add = await runGit(['add', '--', ...status.files])
  if (add.output) outputs.push(add.output)
  if (!add.ok) return { ok: false, code: add.code, output: outputs.join('\n') }

  const commit = await runGit(['commit', '-m', 'chore: publish artwork updates'])
  if (commit.output) outputs.push(commit.output)
  if (!commit.ok) return { ok: false, code: commit.code, output: outputs.join('\n') }

  const push = await runGit(['push', 'origin', 'main'])
  if (push.output) outputs.push(push.output)
  if (!push.ok) return { ok: false, code: push.code, output: outputs.join('\n') }

  return { ok: true, code: 0, output: outputs.join('\n') }
}

function readBody(req, limit) {
  return new Promise((resolvePromise, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new HttpError(413, 'El archivo es demasiado grande.'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolvePromise(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

async function readJsonBody(req) {
  const buffer = await readBody(req, 1024 * 1024)
  try {
    return JSON.parse(buffer.toString('utf-8') || '{}')
  } catch {
    throw new HttpError(400, 'JSON inválido.')
  }
}

function sendJson(res, status, body) {
  const data = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(data)
}

function sendFile(res, filePath, contentType) {
  if (!existsSync(filePath)) {
    sendJson(res, 404, { error: 'Not found' })
    return
  }
  res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' })
  res.end(readFileSync(filePath))
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1')
  const pathname = url.pathname

  if (req.method === 'GET') {
    if (pathname === '/' || pathname === '/index.html') {
      sendFile(res, join(UI_DIR, 'index.html'), 'text/html; charset=utf-8')
      return
    }
    if (pathname === '/app.js') {
      sendFile(res, join(UI_DIR, 'app.js'), 'text/javascript; charset=utf-8')
      return
    }
    if (pathname === '/style.css') {
      sendFile(res, join(UI_DIR, 'style.css'), 'text/css; charset=utf-8')
      return
    }
    if (pathname === '/api/state') {
      sendJson(res, 200, getState())
      return
    }
    if (pathname === '/api/git-status') {
      sendJson(res, 200, await getGitStatus())
      return
    }
    if (pathname === '/api/waitlist') {
      sendJson(res, 200, loadWaitlist())
      return
    }
    if (pathname === '/api/preview') {
      const fullPath = safeResolve(url.searchParams.get('file'))
      if (!fullPath || !existsSync(fullPath)) throw new HttpError(404, 'Imagen no encontrada.')
      const rawWidth = Number(url.searchParams.get('w')) || 640
      const width = Math.min(1600, Math.max(160, Math.round(rawWidth)))
      const buffer = await previewBuffer(fullPath, width)
      res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'no-cache' })
      res.end(buffer)
      return
    }
    sendJson(res, 404, { error: 'Not found' })
    return
  }

  if (req.method === 'POST') {
    if (pathname === '/api/artwork') {
      const body = await readJsonBody(req)
      sendJson(res, 200, saveArtwork(body))
      return
    }
    if (pathname === '/api/tags') {
      const body = await readJsonBody(req)
      sendJson(res, 200, addTag(body))
      return
    }
    if (pathname === '/api/waitlist') {
      const body = await readJsonBody(req)
      sendJson(res, 200, saveWaitlist(body))
      return
    }
    if (pathname === '/api/import') {
      const name = url.searchParams.get('name') || 'artwork'
      const lastModified = Number(url.searchParams.get('mtime'))
      const kind = normalizeKind(url.searchParams.get('kind'))
      const buffer = await readBody(req, 200 * 1024 * 1024)
      const file = importFile(name, buffer, lastModified, kind)
      sendJson(res, 200, { ok: true, file, kind })
      return
    }
    if (pathname === '/api/upload') {
      sendJson(res, 200, await runUpload())
      return
    }
    if (pathname === '/api/publish') {
      sendJson(res, 200, await publishChanges())
      return
    }
    sendJson(res, 404, { error: 'Not found' })
    return
  }

  sendJson(res, 405, { error: 'Method not allowed' })
}

function openBrowser(url) {
  try {
    const command = process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]]
    const child = spawn(command[0], command[1], { stdio: 'ignore', detached: true, windowsHide: true })
    child.on('error', () => {})
    child.unref()
  } catch {
    // The URL is printed to the console as a fallback.
  }
}

const server = createServer((req, res) => {
  handle(req, res).catch((err) => {
    const status = err instanceof HttpError ? err.status : 500
    if (status >= 500) console.error(err)
    if (!res.headersSent) {
      sendJson(res, status, { error: err?.message ?? 'Internal error' })
    } else {
      res.end()
    }
  })
})

const requestedPort = Number(process.env.TAGGER_PORT) || 0
server.listen(requestedPort, '127.0.0.1', () => {
  const { port } = server.address()
  const url = `http://127.0.0.1:${port}/`
  console.log('\nEtiquetador de obras listo.')
  console.log(`Abriendo ${url}`)
  console.log('Dejá esta ventana abierta mientras usás el etiquetador. Para cerrarlo: Ctrl+C.\n')
  if (!process.env.TAGGER_NO_OPEN) openBrowser(url)
})
