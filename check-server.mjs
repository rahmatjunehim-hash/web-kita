import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { newNote } from './src/core.ts'
const child = spawn(process.execPath, ['server.mjs', '--demo'], {
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'inherit'],
})
try {
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => {
      throw Error('Demo unavailable')
    }),
  ])
  const base = 'http://127.0.0.1:4379'
  const headers = { 'X-Journal': '1', 'Content-Type': 'application/json' }
  const read = async () => (await fetch(base + '/api/journal', { headers })).json()
  const write = (d) => fetch(base + '/api/journal', { headers, method: 'PUT', body: JSON.stringify(d) })
  const one = await read()
  assert.equal(one.data.notes.length, 0)
  const n = { ...newNote('2026-12-22'), body: 'Data contoh' }
  one.data.notes.push(n)
  one.data.drafts = { demo: 'Draf contoh' }
  const copy = JSON.stringify({ version: 1, data: one.data })
  assert.equal((await write(one)).status, 200)
  assert.equal((await write(one)).status, 409)
  const two = await read()
  assert.deepEqual(two.data, one.data)
  two.data.notes = []
  assert.equal((await write(two)).status, 200)
  const three = await read()
  assert.equal(three.data.notes.length, 0)
  three.data = JSON.parse(copy).data
  assert.equal((await write(three)).status, 200)
  assert.deepEqual((await read()).data, one.data)
  const bad = await read()
  bad.data.notes[0].date = 'invalid'
  assert.equal((await write(bad)).status, 400)
  assert.equal((await fetch(base + '/api/journal')).status, 403)
  assert.equal((await fetch(base + '/.private/journal.sqlite')).status, 404)
  console.log('PASS save, conflict 409, restore, validation and local access checks')
} finally {
  child.kill()
}
