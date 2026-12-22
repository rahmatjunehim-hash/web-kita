import test from 'node:test'
import assert from 'node:assert/strict'
import { empty, valid, newNote, decode, normalize, monday, shift, share } from './src/core.ts'
import { analyze } from './src/insights.ts'
import { dayPeriod } from './src/core.ts'
import { daysUntilWeekEnd, reviewed, reviewChecks, weekEnd } from './src/weekly.ts'
import { merge } from './src/merge.ts'
test('Review mingguan mengikuti Minggu dan H-3', () => {
  assert.equal(weekEnd('2026-12-24'), '2026-12-27')
  assert.equal(daysUntilWeekEnd('2026-12-24'), 3)
  assert.equal(daysUntilWeekEnd('2026-12-27'), 0)
})
test('Catatan lama selesai, catatan baru dan perubahan perlu ditinjau', () => {
  const d = { ...empty(), reviewStart: '2026-12-21' }
  const old = { ...newNote('2026-12-20'), updated: 1 }
  const fresh = { ...newNote('2026-12-22'), updated: 2 }
  assert.equal(reviewed(old, d), true)
  assert.equal(reviewed(fresh, d), false)
  const checked = { ...d, weeklyChecks: reviewChecks([fresh], d, true) }
  assert.equal(reviewed(fresh, checked), true)
  assert.equal(reviewed({ ...fresh, updated: 3 }, checked), false)
  assert.equal(reviewed(old, { ...d, weeklyChecks: reviewChecks([old], d, false) }), false)
})
test('Centang dari dua perangkat untuk catatan berbeda dapat digabung', () => {
  const base = empty()
  const result = merge(base, { ...base, weeklyChecks: { a: '1' } }, { ...base, weeklyChecks: { b: '2' } })
  assert.deepEqual(result.weeklyChecks, { a: '1', b: '2' })
})
test('Local sky and greeting share all four time boundaries', () => {
  assert.deepEqual([0, 4, 5, 9, 10, 15, 16, 17, 18, 23].map(dayPeriod), [
    'malam',
    'malam',
    'pagi',
    'pagi',
    'siang',
    'siang',
    'sore',
    'sore',
    'malam',
    'malam',
  ])
})
import { excel } from './src/export.ts'
import Excel from 'exceljs'
test('tanggal lokal, minggu lintas tahun dan tanggal ambigu', async () => {
  assert.equal(shift('2024-02-28', 1), '2024-02-29')
  assert.equal(monday('2027-01-01'), '2026-12-28')
  assert.equal(
    (await decode('kemarin.txt', 'Note hari ini\nRapat 3 November 2026', 'test')).date,
    '',
  )
  assert.equal((await decode('23 Oktober 2026.txt', 'Note 24 Oktober 2026', 'test')).date, '')
  assert.equal((await decode('tanggal.txt', 'Note 31 Februari 2026', 'test')).date, '')
})
test('deteksi teks bebas, tanpa duplikasi dan tanpa bagian pribadi', () => {
  const n = {
    ...newNote('2026-12-22'),
    body: '- Rilis fitur selesai\n- Nunggu tim gudang\n- Nunggu tim gudang\n- Besok revisi\n- Sponsor: ✅\n- Belum selesai',
  }
  const { items } = analyze([n, { ...n, kind: 'Pribadi', body: 'hasil khusus selesai' }], [])
  assert.deepEqual(
    items.map((i) => i.section),
    ['Pencapaian', 'Kendala', 'Plan & Strategi', 'Kendala'],
  )
  assert.equal(analyze([n], [{ source: n.id, line: '- Nunggu tim gudang' }]).items.length, 3)
})
test('pencarian dan penyamaran', async () => {
  const s = 'try-on Try On tryon'
  assert.equal(normalize(s, empty().aliases), 'tryon tryon tryon')
  const raw = 'email: contoh@example.com\npassword: TEST_ONLY\n+62 812-3333-4444'
  const n = await decode('uji.txt', raw, '123')
  assert.ok(!/example|TEST_ONLY|3333/.test(JSON.stringify(n)))
  assert.ok(!share('@contoh').includes('contoh'))
})
test('Excel dapat dibuka kembali, formula literal, semua teks panjang tersimpan', async () => {
  const n = { ...newNote('2026-11-03'), title: '=1+1', body: 'catatan 😀'.repeat(4800) }
  const bytes = await excel([n], [], 'Ringkasan')
  const wb = new Excel.Workbook()
  await wb.xlsx.load(bytes)
  assert.equal(wb.worksheets.length, 5)
  const sheet = wb.getWorksheet('Catatan')
  assert.equal(sheet.getCell('B2').value, n.title)
  assert.equal(sheet.getCell('A2').value.toISOString().slice(0, 10), n.date)
  assert.equal(sheet.getColumn(6).values.slice(2).join(''), n.body)
})
test('cadangan versi 1 dan validasi', () => {
  const data = empty()
  data.notes.push(newNote('2026-02-01'))
  assert.ok(valid(JSON.parse(JSON.stringify({ version: 1, data })).data))
  assert.ok(!valid({ ...data, tasks: [{}] }))
})
test('Profile is optional and accepts local JPEG photos only', () => {
  const profile = { name: 'Test', bio: 'Journal', city: 'Solo', birthday: '2000-02-29', photo: '' }
  assert.ok(valid({ ...empty(), profile }))
  assert.ok(!valid({ ...empty(), profile: { ...profile, birthday: '2021-02-29' } }))
  assert.ok(!valid({ ...empty(), profile: { ...profile, photo: 'https://example.org/pic' } }))
})
