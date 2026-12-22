import Dexie from 'dexie'
import { valid, type Data } from './core'
const db = new Dexie('IseeyouJournal')
db.version(1).stores({ local: 'key' })
const table = db.table('local')
type Snapshot = { rev: number; data: Data; dirty?: boolean }
let rev = 0,
  version = 0,
  offline = false,
  conflict = false,
  saving = false,
  pending: Data | undefined,
  timer = 0
const headers = { 'X-Journal': '1', 'Content-Type': 'application/json' }
export let status = (s: string) => {
  console.log(s)
}
export function listen(fn: typeof status) {
  status = fn
}
async function remote(): Promise<Snapshot> {
  const res = await fetch('/api/journal', { headers, signal: AbortSignal.timeout(3500) })
  if (!res.ok) throw Error()
  const obj = await res.json()
  if (!valid(obj.data)) throw Error()
  return obj
}
export async function load() {
  const local: Snapshot | undefined = await table.get('main')
  const server = await remote().catch(() => undefined)
  const now = local?.dirty ? local : server || local
  if (!now || !valid(now.data))
    throw Error('Server lokal belum tersedia. Jalankan Buka Jurnal.cmd lalu coba lagi.')
  rev = now.rev
  if (now.dirty) {
    pending = now.data
    setTimeout(flush, 300)
  }
  if (!server) {
    offline = true
    setTimeout(() => status('Lokal · offline'), 200)
  } else if (!now.dirty) await table.put({ key: 'main', rev, data: now.data })
  return now.data
}
export function queue(data: Data) {
  version++
  pending = data
  status(conflict ? 'Versi bentrok' : 'Menyimpan…')
  clearTimeout(timer)
  timer = window.setTimeout(flush, 260)
}
async function flush() {
  if (!pending || saving) return
  saving = true
  const current = pending,
    v = version
  try {
    await table.put({ key: 'main', rev, data: current, dirty: true })
    if (conflict) {
      status('Versi bentrok')
      return
    }
    try {
      const res = await fetch('/api/journal', {
        method: 'PUT',
        headers,
        body: JSON.stringify({ data: current, rev }),
        signal: AbortSignal.timeout(4500),
      })
      if (res.status === 409) {
        conflict = true
        status('Versi bentrok')
        return
      }
      if (!res.ok) throw Error()
      rev = (await res.json()).rev
      offline = false
      if (v === version) {
        await table.put({ key: 'main', rev, data: current, dirty: false })
        if (v === version) {
          pending = undefined
          status('Tersimpan')
        }
      }
    } catch {
      offline = true
      status('Lokal · offline')
    }
  } catch {
    status('Gagal simpan')
  } finally {
    saving = false
    if (v !== version) void flush()
  }
}
export async function takeServer() {
  const latest = await remote()
  await table.put({ key: 'main', ...latest, dirty: false })
  pending = undefined
  location.reload()
}
window.addEventListener('pagehide', flush)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) void flush()
})
window.addEventListener('beforeunload', (e) => {
  if (pending && !offline && !conflict) {
    void flush()
    e.preventDefault()
    e.returnValue = true
  }
})
setInterval(() => {
  if (offline && !conflict) {
    if (pending) void flush()
    else
      remote()
        .then((r) => {
          if (!pending && r.rev === rev) {
            offline = false
            status('Tersimpan')
          } else if (!pending) location.reload()
        })
        .catch(() => {})
  }
}, 10000)
