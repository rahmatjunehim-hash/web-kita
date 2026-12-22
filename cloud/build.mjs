import { existsSync, mkdirSync, writeFileSync, readFileSync, cpSync, readdirSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { build } from 'vite'
process.env.VITE_JOURNAL_CLOUD = '1'
const pkg = JSON.parse(readFileSync('node_modules/jose/package.json'))
mkdirSync('.cloud', { recursive: true })
writeFileSync('cloud/lib/core.mjs', stripTypeScriptTypes(readFileSync('src/core.ts', 'utf8')))
for (const dir of ['api', 'lib']) cpSync('cloud/' + dir, '.cloud/' + dir, { recursive: true })
const headers = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
  'X-Robots-Tag': 'noindex, nofollow',
}
writeFileSync(
  '.cloud/package.json',
  JSON.stringify({ private: true, type: 'module', dependencies: { jose: pkg.version } }),
)
writeFileSync(
  '.cloud/vercel.json',
  JSON.stringify({
    framework: null,
    buildCommand: null,
    outputDirectory: 'public',
    regions: ['sin1'],
    headers: [
      { source: '/(.*)', headers: Object.entries(headers).map(([key, value]) => ({ key, value })) },
    ],
  }),
)
writeFileSync('.cloud/.vercelignore', '*.env*\n.private\n*.sqlite*\n*.txt\n*.log\n*.zip\n')
await build({ build: { outDir: '.cloud/public', emptyOutDir: true } })
const allowed =
  /^(?:api\/(?:session|journal|weather)\.mjs|lib\/(?:core|auth|database)\.mjs|(?:package|vercel)\.json|\.vercelignore|public\/(?:assets\/[\w.-]+\.(?:js|css)|index\.html|icon\.svg|lake\.svg|manifest\.webmanifest|registerSW\.js|sw\.js|workbox-[\w-]+\.js))$/
const pass = existsSync('.private/Login Jurnal.txt')
  ? readFileSync('.private/Login Jurnal.txt', 'utf8').trim()
  : null
for (const entry of readdirSync('.cloud', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').replace(/^\.cloud\//, '')
  if (path.startsWith('.vercel/') || path === '.gitignore') continue
  if (!allowed.test(path)) throw Error('Unexpected upload file ' + path)
  const contents = readFileSync('.cloud/' + path)
  if (
    (pass && contents.includes(pass)) ||
    contents.includes('Arsip awal.json') ||
    contents.includes('SQLite format 3')
  )
    throw Error('Private file detected')
}
console.log('Cloud upload checks passed')
