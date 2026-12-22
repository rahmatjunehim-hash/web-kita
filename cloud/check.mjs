import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { empty, newNote } from '../src/core.ts'
import { merge } from '../src/merge.ts'
import { authorized, guard, setSession } from './lib/auth.mjs'
test('Different notes merge and concurrent edits stay separate', () => {
  const a = newNote('2026-12-22'),
    b = newNote('2026-12-23')
  const base = { ...empty(), notes: [a, b] },
    local = structuredClone(base),
    remote = structuredClone(base)
  local.notes[0].body = 'Laptop'
  remote.notes[1].body = 'HP'
  assert.deepEqual(
    merge(base, local, remote).notes.map((n) => n.body),
    ['Laptop', 'HP'],
  )
  remote.notes[0].body = 'Berbeda'
  assert.equal(merge(base, local, remote), null)
  remote.notes.shift()
  assert.equal(merge(base, local, remote), null)
})
test('Session cookie, same-origin and login enforcement', async () => {
  process.env.JOURNAL_SESSION = randomBytes(48).toString('hex')
  const headers = {},
    res = { setHeader: (k, v) => (headers[k] = v) }
  assert.ok(
    !guard(
      {
        headers: { 'x-journal': '1', host: 'journal.test', origin: 'https://other.test' },
        method: 'GET',
      },
      res,
    ),
  )
  await setSession(res, true)
  const cookie = headers['Set-Cookie']
  assert.ok(cookie.includes('Secure; HttpOnly; SameSite=Strict'))
  assert.ok(await authorized({ headers: { cookie } }))
  assert.ok(!(await authorized({ headers: {} })))
})
test('Postgres permissions, revisions and retention', async () => {
  const db = new PGlite()
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;')
    await db.exec(readFileSync('cloud/schema.sql', 'utf8'))
    await db.exec(
      'set role service_role; insert into public.iseeyou_journal(id,rev,data) values(1,1,\'{"notes":[]}\');update public.iseeyou_journal set rev=2 where rev=1; reset role;',
    )
    assert.equal((await db.query('select rev from iseeyou_private.versions')).rows[0].rev, 1)
    for (const role of ['anon', 'authenticated']) {
      await db.exec('set role ' + role)
      await assert.rejects(db.query('select * from public.iseeyou_journal'), { code: '42501' })
      await db.exec('reset role')
    }
  } finally {
    await db.close()
  }
})
test('Profile changes merge with notes and conflicting profiles stay separate', () => {
  const base=empty(),profile={name:'Test',bio:'',city:'',birthday:'',photo:''}
  const remote={...base,profile}, local={...base,notes:[newNote('2026-12-22')]}
  assert.deepEqual(merge(base,local,remote).profile,profile)
  assert.equal(merge(base,{...local,profile:{...profile,city:'Solo'}},remote),null)
})
