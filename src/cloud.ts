import { valid, type Data } from './core'
import { merge } from './merge'
import Dexie from 'dexie'
export const onlineJournal =
  import.meta.env.VITE_JOURNAL_CLOUD === '1' ||
  !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const db = new Dexie('IseeyouPending')
db.version(1).stores({ edits: 'key' })
type Snapshot = { data: Data; rev: number }
type Draft = { base: Snapshot; data: Data; key: string }
const store = db.table<Draft>('edits')
let key = sessionStorage.getItem('journalDraftId') || crypto.randomUUID()
if (onlineJournal) sessionStorage.setItem('journalDraftId', key)
let base: Snapshot,
  pending: Data | undefined,
  busy = false,
  collision = false,
  change = 0
let apply: (d: Data) => void = () => {},
  status: (s: string) => void = () => {},
  timer = 0,
  locked = false
const headers = { 'X-Journal': '1', 'Content-Type': 'application/json' }
export async function session(method = 'GET', password?: string) {
  return await fetch('/api/session', {
    method,
    headers,
    cache: 'no-store',
    body: password ? JSON.stringify({ password }) : undefined,
    signal: AbortSignal.timeout(12000),
  })
}
async function call(path: string, body?: Snapshot) {
  const res = await fetch('/api/journal' + path, {
    method: body ? 'PUT' : 'GET',
    headers,
    cache: 'no-store',
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(14000),
  })
  if (res.status === 401) {
    locked = true
    window.dispatchEvent(new Event('locked'))
    throw Error('Unauthorized')
  }
  return res
}
async function read() {
  const res = await call('')
  if (!res.ok) throw Error('Database belum siap.')
  const snap = await res.json()
  if (snap.offline) window.setTimeout(() => status('Lokal · offline'), 300)
  if (!valid(snap.data) || !Number.isSafeInteger(snap.rev)) throw Error('Data tidak valid.')
  return snap as Snapshot
}
export async function loadCloud() {
  locked = false
  base = await read()
  const drafts = await store.toArray()
  const ours = drafts.find((d) => d.key === key)
  if (ours) {
    pending = ours.data
    base = ours.base
  } else if (drafts.length) window.setTimeout(() => status('Ada draf lokal'), 500)
  const timerId = window.setInterval(refresh, 15000)
  window.addEventListener('online', refresh)
  window.addEventListener('focus', refresh)
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => (document.hidden ? flush() : refresh()))
  window.addEventListener('beforeunload', (e) => {
    if (pending && !locked) {
      void flush()
      e.preventDefault()
      e.returnValue = true
    }
  })
  window.addEventListener('locked', () => clearInterval(timerId))
  if (pending) window.setTimeout(flush, 500)
  return pending || base.data
}
export function cloudListen(fn: typeof status, onUpdate: typeof apply) {
  status = fn
  apply = onUpdate
}
export function queueCloud(data: Data) {
  pending = data
  change++
  status(collision ? 'Versi bentrok' : 'Menyimpan…')
  void store.put({ key, base, data }).catch(() => status('Gagal simpan'))
  clearTimeout(timer)
  timer = window.setTimeout(flush, 600)
}
async function flush() {
  if (!pending || busy || collision || locked) return
  busy = true
  const data = pending,
    v = change
  try {
    const res = await call('', { rev: base.rev, data })
    if (res.status === 409) {
      const fresh = await read()
      const combined = merge(base.data, pending, fresh.data)
      if (!combined) {
        collision = true
        status('Versi bentrok')
        return
      }
      base = fresh
      apply(combined)
      queueCloud(combined)
      return
    }
    if (!res.ok) {
      status(
        res.status === 413
          ? 'Ukuran terlalu besar'
          : res.status === 503
            ? 'Lokal · offline'
            : 'Gagal simpan',
      )
      return
    }
    base = { data, rev: (await res.json()).rev }
    if (v === change) {
      pending = undefined
      await store.delete(key)
      if (v === change) status('Tersimpan')
    } else if (pending) await store.put({ key, base, data: pending })
  } catch {
    status(locked ? 'Masuk kembali' : 'Lokal · offline')
  } finally {
    busy = false
    if (v !== change) void flush()
  }
}
async function refresh() {
  if (locked || busy || document.hidden || !base || collision) return
  if (pending) return void flush()
  const v = change,
    prior = base
  try {
    const res = await call('?head=1')
    if (!res.ok) throw Error()
    const meta = await res.json()
    if (meta.offline) throw Error()
    const rev = meta.rev
    if (v !== change || prior !== base) return
    if (rev > base.rev) {
      if (
        document.querySelector('dialog[open]') ||
        document.activeElement?.matches('input,textarea,select')
      )
        return
      const newer = await read()
      if (
        v !== change ||
        prior !== base ||
        document.querySelector('dialog[open]') ||
        document.activeElement?.matches('input,textarea,select')
      )
        return
      base = newer
      apply(base.data)
    }
    status('Tersimpan')
  } catch {
    if (v === change) status('Lokal · offline')
  }
}
export async function reloadCloud() {
  if (busy) throw Error('Menyimpan')
  const remote = await read()
  if (remote.rev <= base.rev) throw Error('Belum terhubung')
  await store.delete(key)
  pending = undefined
  location.reload()
}
export async function logout() {
  await flush()
  if (pending || busy) throw Error('Selesaikan sinkronisasi dahulu.')
  const res = await session('DELETE')
  if (!res.ok) throw Error('Koneksi gagal.')
  sessionStorage.removeItem('journalDraftId')
  location.reload()
}
export async function recoverDrafts() {
  const all = await store.toArray()
  return all.map((d) => d.data)
}
