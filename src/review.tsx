import { useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Copy,
  FileSpreadsheet,
  Flag,
  Save,
  ShieldCheck,
  CheckCircle2,
  Presentation,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  active,
  waiting,
  inside,
  iso,
  shift,
  monday,
  fmt,
  title,
  share,
  tags,
  type Data,
  type Note,
  type Task,
} from './core'
import { analyze } from './insights'
import { Scenery } from './components'
type Props = {
  data: Data
  notes: Note[]
  tasks: Task[]
  date: string
  open: (n: Note, text?: string) => void
  source: (t: Task) => void
  update: (p: Partial<Data>) => void
  book: (n: Note[], t: Task[], s: string) => void
  notify: (s: string) => void
}
export function Review({ data, notes, tasks, date, open, source, update, book, notify }: Props) {
  const [a, start] = useState(monday(date)),
    [b, end] = useState(shift(monday(date), 6)),
    [type, set] = useState('Mingguan'),
    [tag, filter] = useState('Semua proyek'),
    [tab, select] = useState('Laporan'),
    [meeting, setMeeting] = useState(false),
    [section, setSection] = useState(0)
  const key = a + '_' + b + '_' + tag
  const draft = data.drafts?.[key] ?? null
  const goalKey = monday(a) + '_' + tag
  const setGoal = (goal: string) => update({ goals: { ...data.goals, [goalKey]: goal } })
  function period(t: string, d: string) {
    set(t)
    let x = d,
      y = d
    if (t === 'Mingguan' || t === 'Sen–Sab') {
      x = monday(d)
      y = shift(x, t === 'Mingguan' ? 6 : 5)
    }
    if (t === 'Bulanan') {
      x = d.slice(0, 7) + '-01'
      y = shift(shift(x, 32).slice(0, 7) + '-01', -1)
    }
    start(x)
    end(y)
  }
  const match = (t: { tag: string }) => tag === 'Semua proyek' || tag === t.tag
  const ns = notes.filter((n) => n.kind !== 'Pribadi' && inside(n.date, a, b) && match(n))
  const ts = tasks.filter(
    (t) =>
      match(t) &&
      (inside(t.done, a, b) ||
        inside(t.date, a, b) ||
        inside(t.due, a, b) ||
        (active(t) && t.date <= b && b >= iso())),
  )
  const results = ts.filter((t) => t.state === 'Selesai' && inside(t.done, a, b))
  const stuck = ts
    .filter(waiting)
    .sort(
      (x, y) =>
        Number(!!y.important) - Number(!!x.important) ||
        Number(!!y.due && y.due < iso()) - Number(!!x.due && x.due < iso()) ||
        (x.since || x.date).localeCompare(y.since || y.date),
    )
  const plan = ts.filter((t) => t.state === 'Terbuka'),
    waitingList = ts.filter((t) => t.state === 'Menunggu'),
    miss = waitingList.filter((t) => !t.due)
  const lines = ns
    .filter((n) => !['Mingguan', 'Referensi'].includes(n.kind))
    .flatMap((n) => n.body.split('\n').map((l) => ({ n, l: l.trim() })))
    .filter((x) => x.l.length > 4 && !tasks.some((t) => t.source === x.n.id && t.line?.trim() === x.l))
  const evidence = lines.filter((x) =>
    /✅|\[x\]|nunggu|kendala|besok|follow.?up|masukan|selesai|hambatan|rencana/i.test(x.l),
  )

  const format = (s: string, arr: string[]) =>
    s + '\n' + (arr.length ? arr.map((v) => '• ' + share(v)).join('\n') : '—')
  const { items, buckets } = analyze(ns, tasks)
  const draftLines = (section: string, confirmed: string[]) => [
    ...confirmed,
    ...items
      .filter((i) => i.section === section)
      .slice(0, 4)
      .map((i) => '[Tinjau] ' + i.excerpt),
  ]
  const generated = [
    'Evaluasi kerja · ' + fmt(a) + ' – ' + fmt(b),
    format(
      'Pencapaian',
      draftLines(
        buckets[0],
        results.map((t) => t.text),
      ),
    ),
    format(
      'Kendala',
      draftLines(
        buckets[1],
        stuck.map((t) => t.text + ' (' + t.state + ')'),
      ),
    ),
    format(
      'Plan & Strategi',
      draftLines(
        buckets[2],
        plan.map((t) => t.text + (t.due ? ' · ' + fmt(t.due) : '')),
      ),
    ),
    format('Masukan Tim', draftLines(buckets[3], [])),
  ].join('\n\n')
  const text = draft ?? generated
  const writeDraft = (s: string) => update({ drafts: { ...data.drafts, [key]: s } })
  const prevEnd = shift(a, -1),
    prevStart = shift(a, -Math.round((Date.parse(b) - Date.parse(a)) / 86400000) - 1)
  const prev = tasks.filter((t) => match(t) && inside(t.done, prevStart, prevEnd)).length
  const top = stuck[0]
  const series = tags
    .map((t) => ({ tag: t, count: ns.filter((n) => n.tag === t).length }))
    .filter((x) => x.count)
    .sort((x, y) => y.count - x.count)
  const group = tags
    .map((k) => ({ k, n: results.filter((t) => t.tag === k).length }))
    .sort((x, y) => y.n - x.n)[0]
  const gap = miss.length
    ? miss.length +
      ' tugas menunggu tanpa jadwal cek. Pilih satu dan tentukan kapan perlu ditanyakan kembali.'
    : plan.filter((t) => !t.due).length + ' tugas terbuka belum punya tenggat.'
  return (
    <div className="stack">
      <Scenery animate>
        <div className="eyebrow">
          <BookOpen />
          Evaluasi kerja
        </div>
        <h1>Rekap {type === 'Rentang' ? 'pilihan' : type.toLowerCase()}</h1>
        <div>
          {fmt(a)} – {fmt(b)}
        </div>
      </Scenery>
      <div className="card pad stack periodPanel">
        <div className="flex wrap periodOptions">
          {['Harian', 'Mingguan', 'Sen–Sab', 'Bulanan', 'Rentang'].map((t) => (
            <button key={t} className={type === t ? 'active' : ''} onClick={() => period(t, date)}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex wrap dateRange">
          <label>
            <span>Mulai</span>
            <input
              type="date"
              aria-label="Mulai"
              value={a}
              onChange={(e) =>
                e.target.value &&
                (type === 'Rentang' ? start(e.target.value) : period(type, e.target.value))
              }
            />
          </label>
          <label>
            <span>Sampai</span>
            <input
              type="date"
              aria-label="Sampai"
              min={a}
              value={b}
              onChange={(e) => {
                if (e.target.value) {
                  set('Rentang')
                  end(e.target.value)
                }
              }}
            />
          </label>
          <select aria-label="Proyek" value={tag} onChange={(e) => filter(e.target.value)}>
            {['Semua proyek', ...tags].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="flex wrap reportTabs">
          {['Laporan', 'Refleksi pribadi', 'Tersimpan'].map((t) => (
            <button key={t} className={tab === t ? 'primary' : ''} onClick={() => select(t)}>
              {t}
            </button>
          ))}
        </div>
        <button className={meeting ? 'meetingLaunch isOn' : 'meetingLaunch'} onClick={() => setMeeting(!meeting)}>
          {meeting ? <X /> : <Presentation />}
          {meeting ? 'Keluar dari mode rapat' : 'Mulai presentasi'}
        </button>
      </div>
      {meeting && tab === 'Laporan' && <nav className="meetingNav card" aria-label="Bagian presentasi">
        <button aria-label="Bagian sebelumnya" disabled={section === 0} onClick={() => setSection(Math.max(0, section - 1))}><ChevronLeft /></button>
        {['Ringkasan', 'Pencapaian', 'Kendala', 'Langkah berikutnya', 'Catatan'].map((label, i) =>
          <button key={label} className={section === i ? 'active' : ''} aria-current={section === i ? 'step' : undefined} onClick={() => setSection(i)}><small>0{i + 1}</small>{label}</button>
        )}
        <button aria-label="Bagian berikutnya" disabled={section === 4} onClick={() => setSection(Math.min(4, section + 1))}><ChevronRight /></button>
      </nav>}
      {b < a ? (
        <p>Periksa kembali rentang tanggal.</p>
      ) : tab === 'Tersimpan' ? (
        <div className="card pad">
          <h2>Versi final</h2>
          {!data.reports.length && <p>Belum ada laporan yang disimpan.</p>}
          {data.reports.map((r) => (
            <details key={r.id}>
              <summary>
                {fmt(r.start)} – {fmt(r.end)} · disimpan {r.created}
              </summary>
              <pre>{r.text}</pre>
              <button
                onClick={() => navigator.clipboard.writeText(r.text).then(() => notify('Disalin'))}
              >
                Salin
              </button>
            </details>
          ))}
        </div>
      ) : tab === 'Refleksi pribadi' ? (
        <div className="card pad stack">
          <h2>
            <ShieldCheck />
            Hanya untukmu
          </h2>
          {series.length > 0 && (
            <div>
              <h3>Catatan per proyek</h3>
              {series.map((s) => (
                <button
                  key={s.tag}
                  className="histogram"
                  title="Tampilkan proyek"
                  onClick={() => filter(s.tag)}
                >
                  <span>{s.tag}</span>
                  <span className="track">
                    <span style={{ width: (s.count / series[0].count) * 100 + '%' }} />
                  </span>
                  <b>{s.count}</b>
                </button>
              ))}
            </div>
          )}
          <small>
            Bagian ini tidak ikut dalam laporan atau Excel. Berdasarkan tugas terkonfirmasi dan status
            terkini.
          </small>
          {!ts.length ? (
            <p>Belum ada tugas terkonfirmasi. Kutipan catatan bisa membantumu menilai minggu ini.</p>
          ) : (
            <>
              <h3>Yang berjalan baik</h3>
              <p>
                {group.n
                  ? group.n +
                    ' tugas ' +
                    group.k +
                    ' selesai. ' +
                    (prev
                      ? 'Periode sebelumnya mencatat ' +
                        prev +
                        ' tugas selesai di seluruh proyek terpilih.'
                      : 'Belum ada pembanding di periode sebelumnya.')
                  : 'Belum ada penyelesaian yang dikonfirmasi.'}
              </p>
              {results.slice(0, 3).map((t) => (
                <button className="row" key={t.id} onClick={() => source(t)}>
                  <CheckCircle2 />
                  {t.text}
                </button>
              ))}
              <h3>Tantangan terbesar</h3>
              {top ? (
                <button className="row" onClick={() => source(top)}>
                  <Flag />
                  {top.text} ·{' '}
                  {top.important
                    ? 'Dampak besar'
                    : top.due && top.due < iso()
                      ? 'Lewat tenggat'
                      : top.state}{' '}
                  · sejak {fmt(top.since || top.date)}
                  <ArrowUpRight />
                </button>
              ) : (
                <p>Belum ada hambatan yang ditandai.</p>
              )}
              <h3>Catatan tegas</h3>
              <p>
                {miss.length || plan.some((t) => !t.due)
                  ? gap
                  : 'Tidak ada tugas menunggu yang kehilangan jadwal cek.'}
              </p>
              {miss.map((t) => (
                <button key={t.id} className="row" onClick={() => source(t)}>
                  {t.text}
                  <ArrowUpRight />
                </button>
              ))}
            </>
          )}
          {items.length > 0 && (
            <details open={!ts.length}>
              <summary>Sinyal dari catatan · perlu ditinjau</summary>
              {buckets.map((k) => {
                const list = items.filter((x) => x.section === k)
                return list.length ? (
                  <div key={k}>
                    <h3>
                      {k} · {list.length} kutipan
                    </h3>
                    {list.slice(0, 3).map((x) => (
                      <button key={x.excerpt} className="row" onClick={() => open(x.n, x.line)}>
                        {x.excerpt}
                        <ArrowUpRight />
                      </button>
                    ))}
                  </div>
                ) : null
              })}
            </details>
          )}
          {data.goals?.[shift(monday(a), -7) + '_' + tag] && (
            <p>Tantangan dari minggu lalu · {data.goals[shift(monday(a), -7) + '_' + tag]}</p>
          )}
          <h3>Tantangan minggu depan</h3>
          <button
            className="soft"
            onClick={() =>
              setGoal(
                miss.length
                  ? 'Tetapkan tanggal cek untuk ' + miss.length + ' pekerjaan yang menunggu.'
                  : stuck.length
                    ? 'Selesaikan satu langkah untuk membuka hambatan “' +
                      stuck[0].text.slice(0, 90) +
                      '”.'
                    : plan.length
                      ? 'Tuntaskan satu prioritas sebelum menambah pekerjaan baru.'
                      : 'Tutup tiga hari kerja dengan satu hasil, satu kendala, dan satu langkah berikutnya.',
              )
            }
          >
            Gunakan saran dari periode ini
          </button>
          <textarea
            aria-label="Tantangan"
            value={data.goals?.[goalKey] ?? data.goal}
            onChange={(e) => setGoal(e.target.value)}
          />
          <p>
            Kelengkapan jadwal cek ·{' '}
            {waitingList.length
              ? waitingList.length - miss.length + ' dari ' + waitingList.length
              : 'Tidak ada kasus'}
          </p>
        </div>
      ) : (
        <>
          <div className={'card pad stack ' + (meeting ? 'meetingReport' : '')}>
            <div className="line wrap">
              <h2>Draf laporan</h2>
              <small>
                {results.length} selesai · {stuck.length} hambatan · {ns.length} catatan
              </small>
            </div>
            {!meeting && <p>
              Draf memuat tugas terkonfirmasi dan maksimal empat kutipan per bagian. Periksa baris
              [Tinjau] sebelum dibagikan.
            </p>}
            {meeting && <div className="meetingSummary">
              <span>{fmt(a)} – {fmt(b)} · {tag}</span>
              <h2>{['Ringkasan minggu', 'Pencapaian', 'Kendala', 'Langkah berikutnya', 'Catatan pendukung'][section]}</h2>
              <p>{section === 0 ? ns.length + ' catatan · ' + results.length + ' tugas selesai · ' + stuck.length + ' hambatan' : text.split('\n\n')[section] || 'Belum ada catatan untuk bagian ini.'}</p>
            </div>}
            <textarea
              aria-label="Draf laporan"
              className="report"
              value={text}
              onChange={(e) => writeDraft(e.target.value)}
            />
            <div className="flex wrap">
              <button
                className="primary"
                onClick={() => {
                  update({
                    reports: [
                      {
                        id: crypto.randomUUID(),
                        start: a,
                        end: b,
                        text: share(text),
                        created: new Date().toLocaleString('id-ID'),
                      },
                      ...data.reports,
                    ],
                  })
                  notify('Versi final disimpan')
                }}
              >
                <Save />
                Simpan final
              </button>
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(share(text))
                    .then(() => notify('Laporan disalin'))
                    .catch(() => notify('Pilih teks lalu tekan Ctrl+C'))
                }
              >
                <Copy />
                Salin
              </button>
              <button onClick={() => book(ns, ts, text)}>
                <FileSpreadsheet />
                Excel
              </button>
              {draft !== null && (
                <button
                  onClick={() => {
                    if (confirm('Buat ulang dari data terbaru dan ganti suntingan draf?')) {
                      const drafts = { ...data.drafts }
                      delete drafts[key]
                      update({ drafts })
                    }
                  }}
                >
                  Buat ulang
                </button>
              )}
            </div>
            {draft !== null && (
              <small>
                Draf tersunting ikut dicadangkan. Gunakan Buat ulang untuk mengambil perubahan tugas.
              </small>
            )}
          </div>
          <div className="card pad">
            <h2>Telusuri sumber</h2>
            {items.length > 0 && (
              <details>
                <summary>{items.length} baris terdeteksi dari teks bebas</summary>
                {items.map((i) => (
                  <button className="row" key={i.excerpt} onClick={() => open(i.n, i.line)}>
                    {i.section} · {fmt(i.n.date)} · {i.excerpt}
                    <ArrowUpRight />
                  </button>
                ))}
              </details>
            )}
            {ts.map((t) => (
              <button className="row" key={t.id} onClick={() => source(t)}>
                {t.text} · {t.state}
                <ArrowUpRight />
              </button>
            ))}
            {ns.map((n) => (
              <button className="row" key={n.id} onClick={() => open(n)}>
                {fmt(n.date)} · {title(n)}
                <ArrowUpRight />
              </button>
            ))}
            <details open={evidence.length > 0}>
              <summary>{evidence.length} kutipan untuk ditinjau</summary>
              {evidence.map(({ n, l }, i) => (
                <div key={i} className="stack quote">
                  <button className="row" onClick={() => open(n, l)}>
                    {l}
                    <ArrowUpRight />
                  </button>
                  <div className="flex wrap">
                    {['Pencapaian', 'Kendala', 'Plan & Strategi', 'Masukan Tim'].map((k) => (
                      <button
                        key={k}
                        className="soft"
                        onClick={() =>
                          writeDraft(
                            text.includes(k + '\n')
                              ? text.replace(new RegExp(k + '\\n—?'), () => k + '\n• ' + share(l) + '\n')
                              : text + '\n' + k + '\n• ' + share(l),
                          )
                        }
                      >
                        + {k}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </details>
          </div>
        </>
      )}
    </div>
  )
}
