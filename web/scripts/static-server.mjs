// Minimal static server that mimics GitHub Pages: directory → index.html, missing trailing slash → 301,
// unknown path → 404.html with status 404. Used for `npm run preview` and the end-to-end tests.
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { createGzip } from 'node:zlib'

const root = resolve(process.argv[2] ?? '.output/public')
const port = Number(process.argv[3] ?? 4173)

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

async function fileAt(path) {
  try {
    const info = await stat(path)
    return info
  } catch {
    return null
  }
}

function send(req, res, status, path, headers = {}) {
  const type = TYPES[extname(path)] ?? 'application/octet-stream'
  // Compress text like GitHub Pages does, so local Lighthouse numbers are representative.
  const compress = /^(text\/|application\/(json|xml)|image\/svg)/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')
  res.writeHead(status, { 'Content-Type': type, ...(compress && { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' }), ...headers })
  const stream = createReadStream(path)
  if (compress) stream.pipe(createGzip()).pipe(res)
  else stream.pipe(res)
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  let pathname
  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    res.writeHead(400).end()
    return
  }
  const target = normalize(join(root, pathname))
  if (!target.startsWith(root)) {
    res.writeHead(403).end()
    return
  }
  const info = await fileAt(target)
  if (info?.isFile()) return send(req, res, 200, target)
  if (info?.isDirectory()) {
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { Location: `${pathname}/${url.search}` }).end()
      return
    }
    const index = join(target, 'index.html')
    if (await fileAt(index)) return send(req, res, 200, index)
  }
  const notFound = join(root, '404.html')
  if (await fileAt(notFound)) return send(req, res, 404, notFound)
  res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found')
}).listen(port, () => {
  console.log(`Serving ${root} on http://localhost:${port}`)
})
