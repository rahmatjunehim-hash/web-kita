export const id = () => crypto.randomUUID()
export const dayPeriod = (hour: number) =>
  hour < 5 || hour >= 18 ? 'malam' : hour < 10 ? 'pagi' : hour < 16 ? 'siang' : 'sore'
export const iso = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export function shift(date: string, n: number) {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const monday = (d: string) => shift(d, -((new Date(d + 'T12:00:00').getDay() + 6) % 7))
// Calendar cells and note rows share a handful of Indonesian date formats.
const dateFormats = new Map<string, Intl.DateTimeFormat>()
export const fmt = (
  d: string,
  opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
) => {
  if (!d) return 'Belum bertanggal'
  const date = new Date(d + 'T12:00:00')
  if (!Number.isFinite(date.getTime())) return 'Invalid Date'
  const key = JSON.stringify(opts)
  let format = dateFormats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat('id-ID', opts)
    dateFormats.set(key, format)
  }
  return format.format(date)
}
export const full = (d: string) =>
  fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const tags = ['Website', 'Marketplace', 'Event', 'KOL', 'B2B', 'Konten', 'Umum']
export const color = ['#479285', '#9481cf', '#d78c55', '#d27091', '#5389c4', '#baa040', '#758291']
export const kinds = ['Harian', 'Rapat', 'Mingguan', 'Referensi', 'Pribadi']
export const status = ['Terbuka', 'Menunggu', 'Terhambat', 'Selesai', 'Batal']
export type Note = {
  id: string
  title: string
  date: string
  body: string
  kind: string
  tag: string
  pin?: boolean
  deleted?: string
  source?: string
  batch?: string
  hash?: string
  end?: string
  updated: number
  history?: { body: string; title: string; at: number }[]
}
export type Task = {
  id: string
  text: string
  tag: string
  state: string
  date: string
  due: string
  person: string
  source?: string
  line?: string
  done?: string
  since?: string
  important?: boolean
  weekly?: boolean
  log?: string[]
  hidden?: boolean
}
export type Report = { id: string; start: string; end: string; text: string; created: string }
export type Profile = { name: string; bio: string; birthday: string; city: string; photo: string }
export type Data = {
  profile?: Profile
  notes: Note[]
  tasks: Task[]
  reports: Report[]
  goal: string
  goals?: Record<string, string>
  drafts?: Record<string, string>
  weeklyChecks?: Record<string, string>
  reviewStart?: string
  aliases: string
  queries: string[]
  lastBackup?: string
}
export const empty = (): Data => ({
  notes: [],
  tasks: [],
  reports: [],
  goal: 'Isi jadwal cek untuk setiap tugas yang menunggu.',
  aliases: 'tryon, try-on, try on\nsoftlens, soflens\nfollowup, follow up, follow-up',
  queries: [],
})
export const newNote = (date: string, tag = 'Umum', kind = 'Harian'): Note => ({
  date,
  tag,
  kind,
  id: id(),
  title: '',
  body: '',
  updated: Date.now(),
})
export const title = (n: Note) =>
  n.title.trim() || n.body.trim().split('\n')[0].slice(0, 70) || 'Catatan tanpa judul'
export function project(s: string) {
  return /marketplace|keranjang|checkout/i.test(s)
    ? tags[1]
    : /\bkol\b/i.test(s)
      ? tags[3]
      : /sponsor|event|proposal|gedung/i.test(s)
        ? tags[2]
        : /web|try.?on|katalog|photobooth/i.test(s)
          ? tags[0]
          : /b2b|merchant/i.test(s)
            ? tags[4]
            : /konten|reels/i.test(s)
              ? tags[5]
              : tags[6]
}
export function scrub(s: string) {
  return s
    .replace(
      /^.*(?:passw(?:ord|d)|kata sandi|api[-_ ]?key|access.token|secret.key|private.key|(?:login|sandi|pwd)\s*[:=]).*$/gim,
      '[Informasi akses disamarkan]',
    )
    .replace(/[\w.+-]+@[\w.-]+\.\w+/g, '[email disamarkan]')
    .replace(/(?:\+?62[ -]?|0)8(?:[ -]?\d){7,12}/g, '[nomor disamarkan]')
}
export const share = (s: string) =>
  scrub(s)
    .replace(/@[\w.]+/g, '[kontak]')
    .replace(/https?:\/\/\S+/g, '[tautan]')
export async function decode(name: string, raw: string, batch: string, year?: number) {
  const body = scrub(raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'))
  const first = body.trim().split('\n')[0]
  const months =
    'januari februari maret april mei juni juli agustus september oktober november desember'.split(
      ' ',
    )
  function parse(str: string) {
    const m = str
      .toLowerCase()
      .match(
        /(?:^|[^\d])(?:(\d{1,2})\s*[-–]\s*)?(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b(?:\s+(20\d{2}))?/,
      )
    if (!m || (!m[4] && !year) || /sebelum|gatau|kemarin/i.test(str)) return
    const day = (v: string) =>
      [m[4] || year, String(months.indexOf(m[3]) + 1).padStart(2, '0'), v.padStart(2, '0')].join(
        '-',
      )
    const date = day(m[1] || m[2]),
      end = m[1] ? day(m[2]) : ''
    if (shift(date, 0) === date && (!end || (shift(end, 0) === end && end >= date)))
      return { date, end }
  }
  const a = parse(first),
    b = parse(name)
  const d = a && b && a.date !== b.date ? undefined : a || b
  const kind = /mingguan|1 minggu terakhir/i.test(first)
    ? 'Mingguan'
    : /meet|rapat/i.test(first + name)
      ? 'Rapat'
      : /standart|kategori jelek|jelek :/i.test(first)
        ? 'Referensi'
        : 'Harian'
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.trim()))),
  ).join('-')
  const subject =
    body
      .split('\n')
      .find((l) => l.trim().length > 5 && !/^\s*(?:#|note|job apa|\[|halo kak)/i.test(l)) || ''
  const heading =
    kind === 'Mingguan'
      ? 'Evaluasi mingguan'
      : kind === 'Rapat'
        ? /besok/i.test(first)
          ? 'Persiapan rapat'
          : 'Rekap rapat'
        : subject
            .replace(/^\s*\d+[.)]\s*/, '')
            .replace(/✅|:\s*$/g, '')
            .trim()
            .slice(0, 65) || name.replace(/\.txt$/i, '')
  return {
    ...newNote(d?.date || '', project(subject + ' ' + first), kind),
    title: heading,
    body,
    batch,
    hash,
    source: scrub(name),
    end: d?.end,
  }
}
export const active = (t: Task) => !['Selesai', 'Batal'].includes(t.state)
export const waiting = (t: Task) => ['Menunggu', 'Terhambat'].includes(t.state)
export const inside = (d: string | undefined, a: string, b: string) => !!d && d >= a && d <= b
export function normalize(s: string, aliases: string) {
  let v = s.toLowerCase()
  for (const line of aliases.split('\n')) {
    const words = line
      .toLowerCase()
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
    for (const w of words.slice(1)) v = v.replaceAll(w, words[0])
  }
  return v.replace(/\s+/g, ' ').trim()
}
export function valid(d: any): d is Data {
  const strings = (o: any, keys: string[]) => o && keys.every((k) => typeof o[k] === 'string')
  const list = (a: any, fields: string[]) =>
    Array.isArray(a) &&
    a.every((o) => strings(o, ['id', ...fields])) &&
    new Set(a.map((o) => o.id)).size === a.length
  const dict = (x: any) =>
    x === undefined ||
    (!!x && typeof x === 'object' && Object.values(x).every((v) => typeof v === 'string'))
  const calendar = (s: any) =>
    s === '' || (typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && shift(s, 0) === s)
  const optional = (o: any, keys: string[]) =>
    keys.every((k) => o[k] === undefined || typeof o[k] === 'string')
  return (
    strings(d, ['goal', 'aliases']) &&
    (d.profile === undefined ||
      (strings(d.profile, ['name', 'bio', 'birthday', 'city', 'photo']) &&
        d.profile.name.trim().length > 0 &&
        d.profile.name.length <= 50 &&
        d.profile.bio.length <= 240 &&
        d.profile.city.length <= 80 &&
        calendar(d.profile.birthday) &&
        d.profile.birthday <= iso() &&
        d.profile.photo.length <= 100000 &&
        (!d.profile.photo ||
          /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(d.profile.photo)))) &&
    dict(d.drafts) &&
    dict(d.goals) &&
    dict(d.weeklyChecks) &&
    (d.reviewStart === undefined || calendar(d.reviewStart)) &&
    list(d.notes, ['date', 'body', 'title', 'kind', 'tag']) &&
    list(d.tasks, ['state', 'date', 'text', 'due', 'person', 'tag']) &&
    list(d.reports, ['start', 'end', 'text', 'created']) &&
    d.notes.every(
      (n: any) =>
        calendar(n.date) &&
        optional(n, ['source', 'deleted', 'batch', 'hash', 'end']) &&
        kinds.includes(n.kind) &&
        tags.includes(n.tag) &&
        (!n.history ||
          (Array.isArray(n.history) && n.history.every((v: any) => strings(v, ['body', 'title'])))),
    ) &&
    d.tasks.every(
      (t: any) =>
        calendar(t.date) &&
        calendar(t.due) &&
        calendar(t.done || '') &&
        status.includes(t.state) &&
        optional(t, ['line', 'source', 'since']) &&
        (!t.log || (Array.isArray(t.log) && t.log.every((v: any) => typeof v === 'string'))),
    ) &&
    d.reports.every((r: any) => calendar(r.start) && calendar(r.end)) &&
    Array.isArray(d.queries) &&
    d.queries.every((s: any) => typeof s === 'string')
  )
}
