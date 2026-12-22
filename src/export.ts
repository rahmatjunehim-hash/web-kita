import { type Data, type Note, type Task, share, title } from './core.ts'
export function download(name: string, content: BlobPart, type = 'application/octet-stream') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export function backup(data: Data) {
  download(
    'Iseeyou-' + new Date().toISOString().slice(0, 10) + '.json',
    JSON.stringify({ version: 1, data }),
    'application/json',
  )
}
export async function txt(notes: Note[]) {
  const { zipSync, strToU8 } = await import('fflate')
  download(
    'Iseeyou-TXT.zip',
    zipSync(
      Object.fromEntries(
        notes.map((n, i) => [
          (n.date || 'Tanpa tanggal') + '-' + (i + 1) + '.txt',
          strToU8(title(n) + '\n\n' + n.body),
        ]),
      ),
    ) as BlobPart,
  )
}
export async function excel(notes: Note[], tasks: Task[], report: string) {
  const { default: Excel } = await import('exceljs')
  const book = new Excel.Workbook()
  const day = (s?: string) => (s ? new Date(s + 'T00:00:00Z') : '')
  const parts = (s: string) => share(s).match(/[\s\S]{1,15000}/gu) || ['']
  function sheet(name: string, head: string[], rows: any[][]) {
    const ws = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] })
    ws.columns = head.map((h) => ({
      header: h,
      width: ['Isi', 'Pekerjaan', 'Uraian', 'Sumber', 'Judul'].includes(h) ? 55 : 22,
    }))
    rows.forEach((r) => ws.addRow(r.map((v) => (typeof v === 'string' ? share(v) : v))))
    ws.eachRow((row, i) => {
      row.alignment = { vertical: 'top', wrapText: true }
      row.height =
        i === 1
          ? 26
          : Math.min(
              400,
              Math.max(32, ...Object.values(row.values).map((v) => (String(v).length / 48) * 16)),
            )
      row.eachCell((c) => {
        if (c.value instanceof Date) c.numFmt = 'dd mmm yyyy'
        if (i === 1) {
          c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF11675C' } }
        }
      })
    })
    ws.autoFilter = { from: 'A1', to: { row: 1, column: head.length } }
  }
  sheet(
    'Ringkasan',
    ['Uraian'],
    parts(report).flatMap((s) => s.split('\n').map((l) => [l])),
  )
  sheet(
    'Catatan',
    ['Tanggal', 'Judul', 'Proyek', 'Jenis', 'Bagian', 'Isi', 'ID'],
    notes.flatMap((n) =>
      parts(n.body).map((s, i) => [day(n.date), title(n).slice(0, 500), n.tag, n.kind, i + 1, s, n.id]),
    ),
  )
  sheet(
    'Tugas',
    ['Tanggal', 'Pekerjaan', 'Proyek', 'Status', 'Selesai', 'ID', 'Catatan'],
    tasks.flatMap((t) =>
      parts(t.text).map((p) => [day(t.date), p, t.tag, t.state, day(t.done), t.id, t.source || '']),
    ),
  )
  sheet(
    'Tindak Lanjut',
    ['Jadwal', 'Pekerjaan', 'PIC', 'Status', 'ID'],
    tasks
      .filter((t) => !['Selesai', 'Batal'].includes(t.state))
      .map((t) => [day(t.due), t.text.slice(0, 15000), t.person, t.state, t.id]),
  )
  sheet(
    'Bukti',
    ['Tanggal', 'Sumber', 'ID'],
    notes.map((n) => [day(n.date), n.source || title(n).slice(0, 500), n.id]),
  )
  return await book.xlsx.writeBuffer()
}
