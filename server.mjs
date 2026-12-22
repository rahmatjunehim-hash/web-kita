import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, existsSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'

import { empty, valid } from './src/core.ts'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const testing = process.argv.includes('--demo')
if (!testing) throw Error('Use Buka Jurnal.cmd for the password-protected server')
const port = 4379,
  host = '127.0.0.1',
  origin = 'http://' + host + ':' + port
const db = new DatabaseSync(':memory:')
db.exec(
  'PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS journal (rev INTEGER PRIMARY KEY, content TEXT NOT NULL, at INTEGER NOT NULL)',
)
const latest = db.prepare('SELECT * FROM journal ORDER BY rev DESC LIMIT 1')
const save = db.prepare('INSERT INTO journal(content,at) VALUES(?,?)')
save.run(JSON.stringify(empty()), Date.now())
const root = resolve('dist'),
  mime = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.webmanifest': 'application/manifest+json',
    '.woff2': 'font/woff2',
  }
createServer(async (req, res) => {
  const end = (code, body = '') => {
    res.statusCode = code
    res.end(body)
  }
  try {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    )
    if (
      req.headers.host !== host + ':' + port ||
      (req.headers.origin && req.headers.origin !== origin) ||
      req.headers['sec-fetch-site'] === 'cross-site'
    )
      return end(403)
    const path = new URL(req.url, origin).pathname
    if (path === '/api/journal') {
      res.setHeader('Content-Type', 'application/json')
      if (req.headers['x-journal'] !== '1') return end(403)
      if (req.method === 'GET') {
        const row = latest.get()
        return end(200, '{"rev":' + row.rev + ',"data":' + row.content + '}')
      }
      if (req.method !== 'PUT') return end(405)
      let body = ''
      req.setEncoding('utf8')
      for await (const c of req) {
        body += c
        if (body.length > 30000000) return end(413)
      }
      const { data, rev } = JSON.parse(body)
      if (!valid(data)) return end(400)
      if (latest.get().rev !== rev) return end(409)
      const result = save.run(JSON.stringify(data), Date.now())
      db.prepare('DELETE FROM journal WHERE rev<=?').run(result.lastInsertRowid - 40)
      return end(200, JSON.stringify({ rev: result.lastInsertRowid }))
    }
    const file = resolve(root, path === '/' ? 'index.html' : '.' + decodeURIComponent(path))
    if (!file.startsWith(root + sep) || !existsSync(file) || !mime[extname(file)]) return end(404)
    res.setHeader('Content-Type', mime[extname(file)])
    if (!/\.html$|sw\.js$/.test(file)) res.setHeader('Cache-Control', 'no-cache')
    end(200, readFileSync(file))
  } catch {
    end(500)
  }
}).listen(port, host, () => console.log(origin))
