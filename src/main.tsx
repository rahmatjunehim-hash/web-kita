import { SceneControls, useWeather } from './Weather'
import { useState, useEffect, useRef, useMemo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { usePeriod, useToday } from './localTime'
import { Avatar, ProfileForm, DockIcon } from './Profile'
import { motion, MotionConfig, useReducedMotion } from 'framer-motion'
import {
  NotebookPen,
  CalendarDays,
  Files,
  ListChecks,
  ChartNoAxesColumn,
  Settings2,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  PanelLeft,
  CloudCheck,
  CloudOff,
  Pin,
  Trash2,
  History,
  FileText,
  Sun,
  Moon,
  Check,
  ArrowUpRight,
  BookOpen,
  Download,
  FileUp,
  FileSpreadsheet,
  SquareCheckBig,
  Bold,
  Italic,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Undo2,
  ArrowLeft,
  ArrowRight,
  Clock3,
  CalendarCheck,
  CalendarClock,
  Link2,
  Menu,
  X,
  Archive,
  Goal,
  ShieldCheck,
  PenLine,
  MessageSquareText,
} from 'lucide-react'
import {
  shift,
  monday,
  fmt,
  full,
  id,
  tags,
  color,
  kinds,
  status,
  active,
  waiting,
  title,
  newNote,
  decode,
  valid,
  project,
  normalize,
  type Note,
  type Data,
  type Task,
} from './core'
import { listen, load, queue as queueLocal, takeServer as takeLocal } from './storage'
import {
  onlineJournal,
  loadCloud,
  cloudListen,
  session,
  queueCloud,
  reloadCloud,
  logout,
  recoverDrafts,
} from './cloud'
import { Login } from './Login'
import { Welcome } from './Welcome'
import { JournalLoading } from './JournalLoading'
import { DashboardClock } from './DashboardClock'
import { WeeklyChecklist } from './WeeklyChecklist'
import { backup, txt, excel, download } from './export'
import { Calendar, Modal, days, Scenery, Landing } from './components'
import { Review } from './review'
import './style.css'
import './glass.css'
import './lake.css'
import './welcome.css'

const queue = onlineJournal ? queueCloud : queueLocal
const takeServer = onlineJournal ? reloadCloud : takeLocal
const defaultName = import.meta.env.VITE_DISPLAY_NAME || 'Pemilik'
const dock = [0, 2, 1, 3, 4]
const pages = ['Jurnal', 'Kalender', 'Semua catatan', 'Tindak lanjut', 'Rekap', 'Pengaturan']
const select = (val: string, opts: string[], fn: (v: string) => void, label: string) => (
  <select aria-label={label} value={val} onChange={(e) => fn(e.target.value)}>
    {opts.map((k) => (
      <option key={k}>{k}</option>
    ))}
  </select>
)
function App({ initial }: { initial: Data }) {
  const [atWelcome, setWelcome] = useState(() => location.hash === '#sambutan')
  useEffect(() => {
    const sync = () => setWelcome(location.hash === '#sambutan')
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  const reduce = useReducedMotion()
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 840px)').matches)
  const [direction, setDirection] = useState(1)
  useEffect(() => {
    const media = matchMedia('(max-width: 840px)')
    const change = () => setCompact(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  const [data, setData] = useState(initial),
    current = useRef(data)
  useWeather(data.profile?.city?.trim() || '')
  const ownerName = data.profile?.name || defaultName
  const position = (p: number) => (compact && p < 5 ? dock.indexOf(p) : p)
  const editProfile = () => {
    toggle(false)
    show('Edit profil')
  }
  function update(p: Partial<Data>) {
    const next = { ...current.current, ...p }
    current.current = next
    setData(next)
    queue(next)
  }
  const today = useToday(),
    [date, setDate] = useState(today),
    [page, setPage] = useState(0),
    [modal, show] = useState(''),
    [focus, max] = useState(false),
    [menu, toggle] = useState(false),
    [slim, collapse] = useState(false)
  const [dark, shade] = useState(
    localStorage.theme === 'dark',
  )
  const [saved, setSaved] = useState('Tersimpan'),
    [message, notify] = useState(''),
    [tag, filter] = useState('Semua proyek'),
    [kind, kindFilter] = useState('Semua jenis'),
    [scope, scopeSet] = useState('Semua'),
    [query, search] = useState(''),
    [ids, showIds] = useState<string[]>([])
  const [selected, pick] = useState(''),
    [draft, reset] = useState(newNote(today)),
    [task, edit] = useState<Task>(),
    [mode, modeSet] = useState('Aktif'),
    [taskQ, tsearch] = useState(''),
    [taskTag, taskFilter] = useState('Semua proyek')
  const [pending, stage] = useState<Note[]>([]),
    [errors, err] = useState(0),
    [restore, prepare] = useState<Data>(),
    [launch, welcome] = useState(location.hash === '#mulai'),
    [origin, setOrigin] = useState(-1),
    [mark, highlight] = useState(''),
    [pretty, preview] = useState(false)
  const editor = useRef<HTMLTextAreaElement>(null),
    worker = useRef<Worker | null>(null),
    seq = useRef(0),
    file = useRef<HTMLInputElement>(null),
    json = useRef<HTMLInputElement>(null)
  const notes = useMemo(
    () =>
      data.notes
        .filter((n) => !n.deleted)
        .sort((a, b) => b.date.localeCompare(a.date) || b.updated - a.updated),
    [data.notes],
  )
  const dayNotes = notes.filter((n) => n.date === date)
  const note =
    notes.find((n) => n.id === selected) || (!selected ? dayNotes[0] : undefined) || draft
  const tasks = data.tasks,
    opened = tasks.filter(active),
    done = tasks.filter((t) => t.done === date && t.state === 'Selesai')
  const due = opened
    .filter((t) => (t.due ? t.due <= date : t.date <= date))
    .sort((a, b) => Number(b.important) - Number(a.important) || a.due.localeCompare(b.due))
  const progress =
    done.length + due.length ? Math.round((100 * done.length) / (done.length + due.length)) : 0
  const trash = data.notes.filter((n) => n.deleted)
  const filtered = notes.filter(
    (n) =>
      (tag === 'Semua proyek' || n.tag === tag) &&
      (kind === 'Semua jenis' || kind === n.kind) &&
      (scope === 'Semua' ||
        (scope === 'Disematkan'
          ? n.pin
          : scope === 'Belum bertanggal'
            ? !n.date
            : scope === 'Impor'
              ? n.source
              : true)) &&
      (!query || ids.includes(n.id)),
  )
  useEffect(() => {
    if (onlineJournal)
      cloudListen(setSaved, (d) => {
        current.current = d
        setData(d)
        notify('Jurnal diperbarui dari perangkat lain')
      })
    else listen(setSaved)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(''), 3600)
      return () => clearTimeout(t)
    }
  }, [message])
  useEffect(() => {
    worker.current = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' })
    worker.current.onmessage = (e) => {
      if (e.data.seq === seq.current) showIds(e.data.ids)
    }
    return () => worker.current?.terminate()
  }, [])
  const searching = !!query && (page === 2 || modal === 'Cari')
  useEffect(() => {
    if (searching) worker.current?.postMessage({ notes, aliases: data.aliases })
  }, [notes, data.aliases, searching])
  useEffect(() => {
    if (searching) worker.current?.postMessage({ seq: ++seq.current, q: query })
  }, [query, notes, searching, data.aliases])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        find()
      }
      if (e.key === 'Escape' && !modal) {
        max(false)
        toggle(false)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        queue(current.current)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  useEffect(() => {
    const e = editor.current
    if (!e || page !== 0 || pretty) return
    const top = window.scrollY
    const start = e.selectionStart
    const end = e.selectionEnd
    const nextHeight = Math.max(238, e.scrollHeight + 6)
    if (Math.abs(e.getBoundingClientRect().height - nextHeight) < 1) return
    e.style.height = nextHeight + 'px'
    // Android may scroll the document when a growing textarea changes height.
    requestAnimationFrame(() => {
      if (document.activeElement !== e) return
      window.scrollTo({ top, behavior: 'instant' })
      if (e.selectionStart !== start || e.selectionEnd !== end) e.setSelectionRange(start, end)
    })
  }, [note.body, page, note.id, focus, pretty])
  useEffect(() => {
    if (mark && page === 0 && editor.current) {
      const el = editor.current,
        at = el.value.toLowerCase().indexOf(mark.toLowerCase())
      if (at >= 0) {
        el.focus()
        el.setSelectionRange(at, at + mark.length)
        const lines = el.value.slice(0, at).split('\n').length
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + lines * 30 - 260)
      }
      highlight('')
    }
  }, [note.id, page, mark])
  function nav(p: number) {
    if (page !== p) setDirection(position(p) > position(page) ? 1 : -1)
    setPage(p)
    show('')
    toggle(false)
    max(false)
    welcome(false)
    preview(false)
    setOrigin(-1)
    window.scrollTo(0, 0)
  }
  function library(t = 'Semua proyek', s = 'Semua') {
    filter(t)
    scopeSet(s)
    kindFilter('Semua jenis')
    search('')
    nav(2)
  }
  function find() {
    filter('Semua proyek')
    kindFilter('Semua jenis')
    scopeSet('Semua')
    search('')
    toggle(false)
    show('Cari')
  }
  function go(d: string) {
    setDate(d)
    reset(newNote(d))
    pick('')
    nav(0)
  }
  function open(n: Note, text = '') {
    setDate(n.date || today)
    pick(n.id)
    nav(0)
    setOrigin(page === 0 ? -1 : page)
    highlight(text)
  }
  function create(d = date, k = 'Harian') {
    const n = newNote(d, tag === 'Semua proyek' || page !== 2 ? 'Umum' : tag, k)
    reset(n)
    pick(n.id)
    setDate(d)
    nav(0)
    requestAnimationFrame(() => editor.current?.focus())
  }
  function put(n: Note) {
    update({ notes: [n, ...current.current.notes.filter((x) => x.id !== n.id)] })
  }
  function change(p: Partial<Note>) {
    const existing = current.current.notes.find((x) => x.id === note.id)
    const n = { ...(existing || note), ...p, updated: Date.now() }
    if (
      existing &&
      ('body' in p || 'title' in p) &&
      (existing.body || existing.title) &&
      (!existing.history?.length || Date.now() - existing.history[0].at > 60000)
    ) {
      n.history = [
        { at: Date.now(), body: existing.body, title: existing.title },
        ...(existing.history || []),
      ].slice(0, 15)
    }
    if (!existing && !n.title && !n.body) {
      reset(n)
      pick(n.id)
      return
    }
    put(n)
    pick(n.id)
  }
  function remove() {
    if (confirm('Pindahkan catatan ini ke sampah?')) {
      put({ ...note, deleted: today })
      go(date)
      notify('Dipindah ke sampah')
    }
  }
  function format(prefix: string, suffix = '', sample = 'teks') {
    const e = editor.current
    if (!e) return
    const a = e.selectionStart,
      b = e.selectionEnd,
      part = e.value.slice(a, b) || sample
    const before = e.value.slice(0, a),
      head = prefix + (prefix === '1. ' && part.includes('\n') ? '' : '')
    const mid = suffix
      ? part
      : part
          .split('\n')
          .map((s, i) => (i ? '\n' + (prefix === '1. ' ? i + 1 + '. ' : prefix) + s : s))
          .join('')
    change({ body: before + head + mid + suffix + e.value.slice(b) })
    requestAnimationFrame(() => {
      e.focus()
      e.setSelectionRange(a + head.length, a + head.length + mid.length)
    })
  }
  function freshTask(text = '', src?: Note, line = '', when = date) {
    const completed = /✅|\[x\]/i.test(text) && !/belum|nunggu/i.test(text)
    const state = completed
      ? 'Selesai'
      : /nunggu|menunggu/i.test(text)
        ? 'Menunggu'
        : /terhambat|kendala/i.test(text)
          ? 'Terhambat'
          : 'Terbuka'
    const clean = text
      .replace(/^\s*(?:\d+\.|-|\*)?\s*(?:\[[ x]\])?\s*/i, '')
      .replaceAll('✅', '')
      .trim()
    const t: Task = {
      id: id(),
      text: clean,
      date: src?.date || when,
      tag: project(clean) === 'Umum' ? src?.tag || 'Umum' : project(clean),
      state,
      due: /besok/i.test(text) ? shift(when, 1) : '',
      person: '',
      source: src?.id,
      line,
      done: completed ? src?.date || '' : undefined,
      hidden: src?.kind === 'Pribadi',
    }
    edit(t)
    show('Tugas')
  }
  function saveTask(t: Task) {
    const old = tasks.find((x) => x.id === t.id),
      changed = old?.state !== t.state
    const item = {
      ...t,
      text: t.text.trim(),
      since: changed ? today : t.since,
      done: t.state === 'Selesai' ? t.done || today : '',
      log: [fmt(today) + ' · ' + t.state + (t.due ? ' · cek ' + fmt(t.due) : ''), ...(t.log || [])],
    }
    const next = [item, ...tasks.filter((x) => x.id !== item.id)]
    if (t.weekly && item.done && changed)
      next.push({
        ...item,
        id: id(),
        state: 'Terbuka',
        done: '',
        date: shift(item.done, 7),
        due: shift(item.done, 7),
        log: [],
        line: undefined,
      })
    update({ tasks: next })
    show('')
    notify(item.done ? 'Tugas selesai' : 'Tugas disimpan')
  }
  function tick(t: Task) {
    saveTask({ ...t, state: active(t) ? 'Selesai' : 'Terbuka', done: active(t) ? today : '' })
  }
  const openTask = (t: Task) => {
    edit(t)
    show('Tugas')
  }
  function source(t: Task) {
    const n = notes.find((x) => x.id === t.source)
    if (n) open(n, t.line || '')
    else openTask(t)
  }
  function taskRow(t: Task) {
    return (
      <div key={t.id} className="task row">
        <button
          className={'check ' + (!active(t) ? 'checked' : '')}
          title={active(t) ? 'Tandai selesai' : 'Buka lagi'}
          onClick={() => tick(t)}
        >
          <span>{!active(t) && <Check />}</span>
        </button>
        <button className="grow text" onClick={() => openTask(t)}>
          <strong>
            {t.important ? '⚑ ' : ''}
            {t.text}
          </strong>
          <small>
            {t.tag} · {t.state}
            {t.person ? ' · ' + t.person : ''}
            {t.due ? ' · ' + fmt(t.due) : ''}
          </small>
        </button>
        {notes.some((n) => n.id === t.source) && (
          <button title="Buka sumber" onClick={() => source(t)}>
            <Link2 />
          </button>
        )}
      </div>
    )
  }
  function snippet(n: Note) {
    const key = query.replaceAll('"', '').trim()
    return key
      ? n.body
          .split('\n')
          .find((l) => normalize(l, data.aliases).includes(normalize(key, data.aliases))) || n.body
      : n.body
  }
  function noteRow(n: Note, compact = false) {
    const s = (compact ? '' : snippet(n)).trim(),
      word = query.replaceAll('"', ''),
      at = s.toLowerCase().indexOf(word.toLowerCase()),
      start = Math.max(0, at - 42)
    return (
      <button
        className="row noteRow"
        key={n.id}
        onClick={() => open(n, query ? s.split('\n')[0] : '')}
      >
        <span className="doc" style={{ color: color[tags.indexOf(n.tag)] }}>
          {n.pin ? <Pin /> : n.kind === 'Rapat' ? <MessageSquareText /> : <FileText />}
        </span>
        <span className="grow text">
          <strong>{title(n)}</strong>
          <small>
            {fmt(n.date)} · {n.tag}
            {compact ? '' : ' · ' + n.kind}
          </small>
          {!compact && (
            <span className="snippet">
              {word && at >= 0 ? (
                <>
                  {s.slice(start, at)}
                  <mark>{s.slice(at, at + word.length)}</mark>
                  {s.slice(at + word.length, at + word.length + 90)}
                </>
              ) : (
                s.slice(0, 160)
              )}
            </span>
          )}
        </span>
        <ChevronRight />
      </button>
    )
  }
  const candidates = (page === 0 ? note.body : '')
    .split('\n')
    .filter(
      (l, i, a) =>
        l.trim().length > 4 &&
        /✅|^\s*(\d+[.)]|- \[)|nunggu|follow.?up|besok|terhambat|^PR\b/i.test(l) &&
        a.indexOf(l) === i &&
        !tasks.some((t) => t.source === note.id && t.line === l),
    )
  const actions: [any, string, string, string?][] = [
    [Bold, 'Tebal', '**', '**'],
    [Italic, 'Miring', '*', '*'],
    [Heading2, 'Judul', '## '],
    [List, 'Daftar', '- '],
    [ListOrdered, 'Nomor', '1. '],
    [SquareCheckBig, 'Kotak centang', '- [ ] '],
    [Quote, 'Kutipan', '> '],
  ]
  function lineTask() {
    const e = editor.current
    if (!e) return
    const l =
      e.value.slice(e.selectionStart, e.selectionEnd) ||
      e.value.split('\n')[e.value.slice(0, e.selectionStart).split('\n').length - 1]
    freshTask(l, l ? note : undefined, l)
  }
  function display(s: string) {
    return s.split('\n').map((l, i) => {
      const checkbox = /^\s*- \[[ x]\]/i.test(l)
      const parts = l.replace(/^(## |>\s*|- \[[ x]\]\s*)/i, '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
      return (
        <div
          key={i}
          className={l.startsWith('## ') ? 'subheading' : l.startsWith('>') ? 'quoted' : ''}
        >
          {checkbox && (
            <input
              aria-label="Centang"
              type="checkbox"
              checked={/\[x\]/i.test(l)}
              onChange={() => {
                const lines = s.split('\n')
                lines[i] = l.replace(/\[([ x])\]/i, (_, v) => (v === ' ' ? '[x]' : '[ ]'))
                change({ body: lines.join('\n') })
              }}
            />
          )}
          {parts.map((p, k) =>
            p.startsWith('**') ? (
              <b key={k}>{p.slice(2, -2)}</b>
            ) : p.startsWith('*') ? (
              <em key={k}>{p.slice(1, -1)}</em>
            ) : (
              p
            ),
          )}
          {!l && <br />}
        </div>
      )
    })
  }
  const week = monday(date)
  const greeting = usePeriod()
  const notToday = date !== today
  const journal = page === 0 && (
    <>
      {!focus && (
        <>
          {origin >= 0 && (
            <button onClick={() => nav(origin)}>
              <ArrowLeft /> Kembali ke {pages[origin]}
            </button>
          )}
          <Scenery>
            <button className="eyebrow jump" aria-label="Buka kalender" onClick={() => nav(1)}>
              <CalendarDays />
              {note.date ? full(date) : 'Belum bertanggal'}
              <ChevronRight />
            </button>
            <h1>
              {!note.date
                ? 'Arsip jurnal'
                : notToday
                  ? 'Jurnal ' + fmt(date, { day: 'numeric', month: 'long' })
                  : 'Selamat ' + greeting + ', ' + ownerName.split(' ')[0]}
            </h1>
            <button className="primary" onClick={() => create(note.date || date)}>
              <Plus />
              Catatan baru
            </button>
          </Scenery>
          <div
            className="strip card"
            onTouchStart={(e) => {
              e.currentTarget.dataset.start = String(e.touches[0].clientX)
              e.currentTarget.dataset.top = String(e.touches[0].clientY)
            }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - Number(e.currentTarget.dataset.start),
                dy = e.changedTouches[0].clientY - Number(e.currentTarget.dataset.top)
              if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 2)
                go(shift(date, dx < 0 ? 7 : -7))
            }}
          >
            <button aria-label="Minggu sebelumnya" onClick={() => go(shift(date, -7))}>
              <ChevronLeft />
            </button>
            <div className="grid7">
              {days.map((d, i) => {
                const v = shift(week, i)
                return (
                  <button
                    key={v}
                    title={full(v)}
                    aria-pressed={date === v}
                    className={v === date ? 'activeDay' : v === today ? 'current' : ''}
                    onClick={() => go(v)}
                  >
                    {v === date && (
                      <motion.div
                        layoutId="day"
                        transition={
                          reduce ? { duration: 0 } : { type: 'spring', stiffness: 440, damping: 32 }
                        }
                        className="daybg"
                      />
                    )}
                    <span>{d}</span>
                    <b>{Number(v.slice(-2))}</b>
                    {notes.some((n) => n.date === v) && <i />}
                  </button>
                )
              })}
            </div>
            <button aria-label="Minggu berikutnya" onClick={() => go(shift(date, 7))}>
              <ChevronRight />
            </button>
            <button className="today" onClick={() => go(today)}>
              Hari ini
            </button>
          </div>
          <WeeklyChecklist data={data} notes={notes} tasks={tasks} update={update} open={open} />
        </>
      )}
      <div className="columns">
        <div className="stack">
          {note.date &&
          (dayNotes.length > 1 ||
            (dayNotes.length === 1 && !notes.some((n) => n.id === note.id))) ? (
            <div className="flex wrap">
              {dayNotes.map((n, i) => (
                <button
                  key={n.id}
                  className={note.id === n.id ? 'active' : ''}
                  onClick={() => open(n)}
                >
                  {i + 1}. {title(n).slice(0, 25)}
                </button>
              ))}
            </div>
          ) : null}
          {!note.date && (
            <label className="card pad">
              Tentukan tanggal catatan
              <input
                type="date"
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    change({ date: e.target.value })
                    setDate(e.target.value)
                  }
                }}
              />
            </label>
          )}
          <div key={date} className="editor card">
            <div className="line editorhead">
              <h2>
                <NotebookPen />
                {!note.date ? 'Tanpa tanggal' : notToday ? 'Catatan harian' : 'Catatan hari ini'}
              </h2>
              <div className="flex">
                <button
                  title="Sematkan"
                  className={note.pin ? 'active' : ''}
                  onClick={() => change({ pin: !note.pin })}
                >
                  <Pin />
                </button>
                <button title="Mode fokus" onClick={() => max(!focus)}>
                  {focus ? <Minimize2 /> : <Maximize2 />}
                </button>
                <button title="Opsi catatan" onClick={() => show('Opsi catatan')}>
                  <MoreHorizontal />
                </button>
              </div>
            </div>
            <div className="paper">
              <input
                className="title"
                placeholder="Judul catatan"
                aria-label="Judul catatan"
                value={note.title}
                onChange={(e) => change({ title: e.target.value })}
              />
              <div className="toolbar">
                {!pretty &&
                  actions.map(([I, t, p, s], i) => (
                    <button
                      key={t}
                      className={i === 3 || i === 6 ? 'sep' : ''}
                      title={t}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => format(p, s)}
                    >
                      <I />
                    </button>
                  ))}
                <button
                  className="read"
                  title={pretty ? 'Edit' : 'Pratinjau'}
                  onClick={() => preview(!pretty)}
                >
                  {pretty ? <PenLine /> : <BookOpen />}
                </button>
              </div>
              {pretty ? (
                <div className="render">{display(note.body)}</div>
              ) : (
                <textarea
                  ref={editor}
                  spellCheck={false}
                  aria-label="Isi catatan"
                  placeholder="Apa yang kamu kerjakan hari ini?"
                  value={note.body}
                  onKeyDown={(e) => {
                    if (e.ctrlKey && e.key === 'Enter') {
                      e.preventDefault()
                      lineTask()
                    }
                    if (e.ctrlKey && ['b', 'i'].includes(e.key)) {
                      e.preventDefault()
                      const p = e.key === 'b' ? '**' : '*'
                      format(p, p)
                    }
                  }}
                  onChange={(e) => change({ body: e.target.value })}
                />
              )}
            </div>
            {compact && !pretty && note.body.trim() && (
              <button
                className="lineTask"
                onMouseDown={(e) => e.preventDefault()}
                onClick={lineTask}
              >
                <ListChecks />
                Jadikan baris ini tugas
                <ArrowUpRight />
              </button>
            )}
            <div className="foot line wrap">
              <div className="flex">
                {select(note.tag, tags, (v) => change({ tag: v }), 'Proyek')}
                {select(note.kind, kinds, (v) => change({ kind: v }), 'Jenis')}
              </div>
              <small>{note.body.trim() ? note.body.trim().split(/\s+/).length : 0} kata</small>
            </div>
          </div>
          {note.source && (
            <small className="source">
              Sumber · {note.source} {note.end && 'sampai ' + fmt(note.end)}
            </small>
          )}
          {(candidates.length > 0 || tasks.some((t) => t.source === note.id)) && (
            <div className="card pad">
              <h2>
                <ListChecks />
                Dari catatan ini
              </h2>
              {tasks.filter((t) => t.source === note.id).map(taskRow)}
              {candidates.length > 0 && (
                <details>
                  <summary>Tinjau {candidates.length} usulan tugas</summary>
                  <p>Periksa isi, tanggal, dan status sebelum menyimpan.</p>
                  {candidates.map((l) => (
                    <button className="row" key={l} onClick={() => freshTask(l, note, l)}>
                      <Plus />
                      {l}
                    </button>
                  ))}
                </details>
              )}
            </div>
          )}
        </div>
        {!focus && (
          <div className="stack">
            <div className="card pad">
              <div className="line">
                <h2>
                  <ListChecks />
                  Fokus {notToday ? 'harian' : 'hari ini'}
                </h2>
                <button aria-label="Tambah tugas" className="soft" onClick={() => freshTask()}>
                  <Plus />
                </button>
              </div>
              <div className="progress">
                <div className="line">
                  <small>
                    {done.length} dari {due.length + done.length} tugas selesai
                  </small>
                  <strong>{progress}%</strong>
                </div>
                <div className="track">
                  <div style={{ width: progress + '%' }} />
                </div>
              </div>
              {due.some((t) => t.date < date) && (
                <small className="carry">
                  {due.filter((t) => t.date < date).length} lanjutan dari hari sebelumnya
                </small>
              )}
              {due.slice(0, 4).map(taskRow)}
              {done.slice(0, 2).map(taskRow)}
              {!due.length && !done.length ? (
                <button className="add" onClick={() => freshTask()}>
                  <Plus />
                  Tambah fokus
                </button>
              ) : (
                <button className="link" onClick={() => nav(3)}>
                  Semua tugas <ArrowRight />
                </button>
              )}
            </div>
            {data.goals?.[week + '_Semua proyek'] && (
              <button className="card pad goal" onClick={() => nav(4)}>
                <Goal />
                {data.goals[week + '_Semua proyek']}
              </button>
            )}
            <div className="card pad recent">
              <div className="line">
                <h2>
                  <Clock3 />
                  Catatan terbaru
                </h2>
                <button aria-label="Semua catatan" onClick={() => library()}>
                  <ArrowUpRight />
                </button>
              </div>
              {notes
                .filter((n) => n.id !== note.id)
                .slice(0, 4)
                .map((n) => noteRow(n, true))}
            </div>
            <button className="primary" onClick={() => show('Tutup hari')}>
              <CalendarCheck />
              Tutup hari
            </button>
          </div>
        )}
      </div>
    </>
  )
  async function importFiles(files: File[]) {
    const batch = id(),
      list: Note[] = []
    let count = 0
    for (const f of files) {
      try {
        const buf = await f.arrayBuffer(),
          raw = new TextDecoder().decode(buf)
        const n = await decode(
          f.name,
          raw.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(buf) : raw,
          batch,
        )
        if (!n.body.trim()) throw Error()
        list.push(n)
      } catch {
        count++
      }
    }
    stage(list)
    err(count)
    show('Impor TXT')
  }
  function duplicate(n: Note, i: number) {
    return (
      data.notes.some((x) => x.hash === n.hash) ||
      pending.slice(0, i).some((x) => x.hash === n.hash)
    )
  }
  const unique = pending.filter((n, i) => !duplicate(n, i))
  const sharedTasks = tasks.filter(
    (t) => !t.hidden && (!t.source || notes.some((n) => n.id === t.source && n.kind !== 'Pribadi')),
  )
  const publicNotes = notes.filter((n) => n.kind !== 'Pribadi')
  async function exportBook(ns = publicNotes, ts = sharedTasks, text = 'Jurnal kerja') {
    try {
      const clean = ns.filter((n) => n.kind !== 'Pribadi')
      notify('Menyusun Excel…')
      const buf = await excel(
        clean,
        ts.filter((t) => sharedTasks.some((x) => x.id === t.id)),
        text +
          '\n' +
          clean.length +
          ' catatan · ' +
          ts.filter((t) => sharedTasks.includes(t)).length +
          ' tugas',
      )
      download(
        'Iseeyou-' + today + '.xlsx',
        buf,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )
      notify('Excel siap diunduh')
    } catch {
      notify('Excel gagal dibuat. Coba lagi saat online.')
    }
  }
  function doBackup() {
    const copy = { ...data, lastBackup: today }
    backup(copy)
    update({ lastBackup: today })
  }
  const results = (page === 2 || modal === 'Cari') && (
    <>
      {filtered.map((n) => noteRow(n))}
      {filtered.length === 0 && <p className="empty">Tidak ada catatan yang cocok.</p>}
    </>
  )
  const searchBar = (
    <div className="search">
      <Search />
      <input
        autoFocus={modal === 'Cari'}
        placeholder="Cari kata, frasa, atau proyek…"
        value={query}
        onChange={(e) => search(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && filtered[0])
            open(filtered[0], snippet(filtered[0]).split('\n')[0])
        }}
      />
      {query && (
        <>
          <button
            title="Simpan pencarian"
            onClick={() => {
              update({ queries: [...new Set([...data.queries, query])] })
              notify('Pencarian disimpan')
            }}
          >
            <Pin />
          </button>
          <button title="Bersihkan" onClick={() => search('')}>
            <X />
          </button>
        </>
      )}
    </div>
  )
  const savedSearch = (
    <div className="flex wrap">
      {data.queries.map((q) => (
        <div className="flex" key={q}>
          <button className="soft" onClick={() => search(q)}>
            {q}
          </button>
          <button
            title="Hapus pencarian"
            onClick={() => update({ queries: data.queries.filter((x) => x !== q) })}
          >
            <X />
          </button>
        </div>
      ))}
    </div>
  )
  const libraryView = page === 2 && (
    <div className="stack">
      <div className="line wrap">
        <h1>{tag === 'Semua proyek' ? 'Semua catatan' : tag}</h1>
        <div className="flex wrap">
          <button onClick={() => file.current?.click()}>
            <FileUp />
            Impor
          </button>
          <button
            onClick={() =>
              exportBook(
                filtered,
                sharedTasks.filter((t) => t.source && filtered.some((n) => n.id === t.source)),
              )
            }
          >
            <FileSpreadsheet />
            Excel
          </button>
          <button className="primary" onClick={() => create(today)}>
            <Plus />
            Catatan baru
          </button>
        </div>
      </div>
      <div className="card pad stack">
        {searchBar}
        {savedSearch}
        <div className="flex wrap">
          {select(
            scope,
            ['Semua', 'Disematkan', 'Belum bertanggal', 'Impor'],
            scopeSet,
            'Kelompok',
          )}
          {select(tag, ['Semua proyek', ...tags], filter, 'Proyek')}
          {select(kind, ['Semua jenis', ...kinds], kindFilter, 'Jenis')}
          <small>{filtered.length} catatan</small>
        </div>
        <div>{results}</div>
      </div>
    </div>
  )
  const taskList = (page === 3 ? tasks : [])
    .filter(
      (t) =>
        (taskTag === 'Semua proyek' || t.tag === taskTag) &&
        normalize([t.text, t.person, t.tag, t.state].join(' '), data.aliases).includes(
          normalize(taskQ.replace('status:', ''), data.aliases),
        ) &&
        (mode === 'Semua' ||
          (mode === 'Aktif' && active(t)) ||
          (mode === 'Terlambat' && active(t) && t.due && t.due < today) ||
          (mode === 'Hari ini' && active(t) && t.due === today) ||
          (mode === 'Tanpa jadwal' && active(t) && !t.due) ||
          mode === t.state),
    )
    .sort(
      (a, b) =>
        Number(!!b.important) - Number(!!a.important) || (a.due || 'z').localeCompare(b.due || 'z'),
    )
  const taskView = page === 3 && (
    <div className="stack">
      <div className="line wrap">
        <h1>Tindak lanjut</h1>
        <button className="primary" onClick={() => freshTask('', undefined, '', today)}>
          <Plus />
          Tugas baru
        </button>
      </div>
      <div className="card pad stack">
        <div className="search">
          <Search />
          <input
            placeholder="Cari tugas, status, PIC…"
            value={taskQ}
            onChange={(e) => tsearch(e.target.value)}
          />
        </div>
        <div className="flex wrap">
          {select(
            mode,
            ['Aktif', 'Hari ini', 'Terlambat', 'Tanpa jadwal', ...status, 'Semua'],
            modeSet,
            'Status',
          )}
          {select(taskTag, ['Semua proyek', ...tags], taskFilter, 'Proyek')}
          <small>{taskList.length} tugas</small>
        </div>
        <div>
          {taskList.map(taskRow)}
          {!taskList.length && (
            <div className="empty">
              <ListChecks />
              <h3>Belum ada tugas di sini</h3>
              <p>
                {compact
                  ? 'Ketuk baris di catatan, lalu pilih “Jadikan baris ini tugas”.'
                  : 'Tekan Ctrl + Enter pada baris catatan untuk menjadikannya tugas.'}
              </p>
              <button className="soft" onClick={() => library()}>
                Pilih catatan
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
  const settings = page === 5 && (
    <div className="stack">
      <h1>Pengaturan</h1>
      <div className="weatherSettings flex wrap">
        <SceneControls settings />
      </div>
      <button className="card pad profileSummary" onClick={editProfile}>
        <Avatar name={ownerName} photo={data.profile?.photo} />
        <span className="grow">
          <strong>{ownerName}</strong>
          <small>{data.profile?.bio || 'Profil pribadi'}</small>
          {data.profile?.city && <small>{data.profile.city}</small>}
        </span>
        <span className="editLink">Edit profil</span>
      </button>
      {onlineJournal && (
        <div className="card pad stack">
          <h2>Akun pribadi</h2>
          <p>
            Sinkronisasi saat jurnal terbuka. Pastikan status Tersimpan sebelum pindah perangkat.
          </p>
          <div className="flex wrap">
            <button className="primary" onClick={() => logout().catch((e) => notify(e.message))}>
              Keluar
            </button>
            <button
              onClick={async () => {
                const drafts = await recoverDrafts()
                if (!drafts.length) notify('Tidak ada draf tertunda')
                else drafts.forEach((d) => backup(d))
              }}
            >
              Unduh draf tertunda
            </button>
          </div>
        </div>
      )}
      <div className="card pad stack">
        <h2>
          <ShieldCheck />
          Data pribadi
        </h2>
        {(!data.lastBackup || shift(data.lastBackup, 7) <= today) && (
          <small className="backupHint">Waktunya menyimpan cadangan mingguan.</small>
        )}
        <p>
          {notes.length} catatan · {tasks.length} tugas · {data.reports.length} laporan.{' '}
          {onlineJournal ? 'Jurnal pribadi di Supabase.' : 'Tersimpan pada komputer ini.'} Cadangan
          JSON mencakup data pribadi, sampah, dan riwayat.
        </p>
        <div className="flex wrap">
          <button className="primary" onClick={doBackup}>
            <Download />
            Cadangkan JSON
          </button>
          <button className="soft" onClick={() => json.current?.click()}>
            <History />
            Pulihkan
          </button>
          <button onClick={() => file.current?.click()}>
            <FileUp />
            Impor TXT
          </button>
          <button onClick={() => txt(notes).catch(() => notify('Gagal membuat ZIP'))}>
            <Archive />
            ZIP semua TXT
          </button>
          <button onClick={() => exportBook()}>
            <FileSpreadsheet />
            Excel
          </button>
        </div>
        <small>
          Cadangan terakhir · {data.lastBackup ? fmt(data.lastBackup) : 'Belum ada'}. Simpan salinan
          setiap minggu. Excel mengecualikan catatan pribadi dan menyamarkan kontak umum. Periksa
          isi sebelum dibagikan.
        </small>
        <button className="row" onClick={() => library('Semua proyek', 'Belum bertanggal')}>
          <CalendarClock />
          Belum bertanggal ({notes.filter((n) => !n.date).length})<ChevronRight />
        </button>
        <details>
          <summary>Riwayat impor</summary>
          {[...new Set(notes.map((n) => n.batch).filter(Boolean))].map((b, i) => (
            <div className="line" key={b}>
              <p>
                {b === 'Arsip awal' ? b : 'Impor ' + (i + 1)} ·{' '}
                {notes.filter((n) => n.batch === b).length} catatan
              </p>
              {b !== 'Arsip awal' && (
                <button
                  onClick={() => {
                    if (confirm('Pindahkan hasil impor yang belum diedit ke sampah?'))
                      update({
                        notes: data.notes.map((n) =>
                          n.batch === b && !n.history?.length ? { ...n, deleted: today } : n,
                        ),
                      })
                  }}
                >
                  Batalkan
                </button>
              )}
            </div>
          ))}
        </details>
        <details>
          <summary>Sampah ({trash.length})</summary>
          <small>Disimpan hingga kamu menghapusnya permanen.</small>
          {trash.map((n) => (
            <div className="line" key={n.id}>
              <span>{title(n)}</span>
              <button title="Pulihkan" onClick={() => put({ ...n, deleted: undefined })}>
                <Undo2 />
              </button>
              <button
                title="Hapus permanen"
                onClick={() => {
                  if (confirm('Hapus permanen dari jurnal aktif?'))
                    update({ notes: data.notes.filter((x) => x.id !== n.id) })
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </details>
      </div>
      <div className="card pad stack">
        <h2>Preferensi</h2>
        <div className="flex wrap">
          <button className="soft" onClick={() => shade(!dark)}>
            {dark ? <Sun /> : <Moon />}Mode {dark ? 'terang' : 'gelap'}
          </button>
          <button
            onClick={() => {
              welcome(true)
              window.scrollTo(0, 0)
            }}
          >
            <BookOpen />
            Halaman pembuka
          </button>
        </div>
        <label>
          Kamus pencarian · pisahkan sinonim dengan koma
          <textarea value={data.aliases} onChange={(e) => update({ aliases: e.target.value })} />
        </label>
        <p>
          Ctrl + K mencari semua catatan. Ctrl + Enter membuat tugas. Ctrl + B dan Ctrl + I
          memformat teks. Ikon buku menampilkan hasilnya.
        </p>
      </div>
    </div>
  )
  const close = () => show('')
  const dialogs: Record<string, ReactNode> = !modal
    ? {}
    : {
        'Edit profil': (
          <ProfileForm
            profile={data.profile}
            name={ownerName}
            close={close}
            save={(profile) => {
              update({ profile })
              close()
            }}
          />
        ),
        Cari: (
          <div className="stack">
            {searchBar}
            {savedSearch}
            <small>
              {filtered.length} catatan · Ctrl + K · Coba “tryon”, proyek:Website atau
              setelah:2026-11-01
            </small>
            <div>
              {query &&
                tasks
                  .filter((t) =>
                    normalize(t.text + ' ' + t.person + ' ' + t.state, data.aliases).includes(
                      normalize(query.replace('status:', ''), data.aliases),
                    ),
                  )
                  .map(taskRow)}
              {results}
            </div>
          </div>
        ),
        'Tutup hari': (
          <div className="stack">
            <p>
              {fmt(date)} · {done.length} selesai · {due.length} perlu dilanjutkan
            </p>
            {done.map(taskRow)}
            {due.map((t) => (
              <div key={t.id}>
                {taskRow(t)}
                <button
                  className="soft"
                  onClick={() => {
                    update({
                      tasks: tasks.map((x) => (x.id === t.id ? { ...x, due: shift(date, 1) } : x)),
                    })
                  }}
                >
                  Lanjut {fmt(shift(date, 1))}
                </button>
              </div>
            ))}
            <button className="primary" onClick={() => nav(4)}>
              Tinjau rekap <ArrowRight />
            </button>
          </div>
        ),
        'Status penyimpanan': (
          <div className="stack">
            <p>
              {saved}.{' '}
              {saved === 'Versi bentrok'
                ? 'Ada versi lebih baru di server. Unduh versi tab ini sebelum memuat data server.'
                : saved === 'Tersimpan'
                  ? onlineJournal
                    ? 'Perubahan sudah masuk ke Supabase.'
                    : 'Perubahan sudah masuk ke jurnal lokal.'
                  : onlineJournal
                    ? 'Periksa koneksi. Unduh cadangan sebelum memuat ulang jika perubahan masih tertunda.'
                    : 'Jalankan Buka Jurnal.cmd bila server berhenti. Cadangkan sebelum menutup halaman.'}
            </p>
            <button onClick={doBackup}>
              <Download />
              Unduh salinan saya
            </button>
            {saved === 'Versi bentrok' && (
              <button
                onClick={() => {
                  backup(data)
                  takeServer().catch(() => notify('Server tidak terhubung'))
                }}
              >
                Unduh dan buka versi server
              </button>
            )}
          </div>
        ),
        'Opsi catatan': (
          <div className="stack">
            <label>
              Tanggal catatan
              <input
                type="date"
                value={note.date}
                onChange={(e) => {
                  change({ date: e.target.value })
                  setDate(e.target.value || today)
                }}
              />
            </label>
            {note.kind === 'Mingguan' && (
              <label>
                Sampai
                <input
                  type="date"
                  min={note.date}
                  value={note.end || ''}
                  onChange={(e) => change({ end: e.target.value })}
                />
              </label>
            )}
            <button className="row" onClick={() => create(date, 'Rapat')}>
              <MessageSquareText />
              Buat catatan rapat
            </button>
            <button
              className="row"
              onClick={() => {
                change({
                  body: note.body + '\n## Keputusan\n- \n## Tindak lanjut\n- [ ] ',
                  kind: 'Rapat',
                })
                close()
              }}
            >
              Tambahkan format rapat
            </button>
            <button
              className="row"
              onClick={() => {
                change({
                  body:
                    note.body +
                    '\n\n## Pencapaian\n- \n## Kendala\n- \n## Rencana\n- \n## Masukan tim\n- ',
                })
                close()
              }}
            >
              Tambahkan format evaluasi
            </button>
            <button className="row" onClick={() => show('Riwayat')}>
              <History />
              Riwayat versi
            </button>
            <button
              className="row"
              onClick={() =>
                download(
                  (note.date || 'Iseeyou') + '.txt',
                  title(note) + '\n\n' + note.body,
                  'text/plain',
                )
              }
            >
              <Download />
              Unduh TXT
            </button>
            <button className="row danger" onClick={remove}>
              <Trash2 />
              Pindah ke sampah
            </button>
          </div>
        ),
        Riwayat: (
          <>
            {!note.history?.length && <p>Belum ada versi sebelumnya.</p>}
            {note.history?.map((h) => (
              <details key={h.at}>
                <summary>
                  {new Date(h.at).toLocaleString('id-ID')} · {h.title}
                </summary>
                <pre>{h.body}</pre>
                <button
                  className="soft"
                  onClick={() => {
                    change({ body: h.body, title: h.title })
                    close()
                  }}
                >
                  Pulihkan versi
                </button>
              </details>
            ))}
          </>
        ),
        Tugas: task && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (task.text.trim()) saveTask(task)
            }}
          >
            <label>
              Pekerjaan
              <textarea
                autoFocus
                required
                value={task.text}
                onChange={(e) => edit({ ...task, text: e.target.value })}
              />
            </label>
            <div className="pair">
              <label>
                Status
                {select(
                  task.state,
                  status,
                  (v) => edit({ ...task, state: v, done: v === 'Selesai' ? today : '' }),
                  'Status',
                )}
              </label>
              <label>
                Proyek{select(task.tag, tags, (v) => edit({ ...task, tag: v }), 'Proyek')}
              </label>
            </div>
            <div className="pair">
              <label>
                Tanggal mulai
                <input
                  type="date"
                  required
                  value={task.date}
                  onChange={(e) => edit({ ...task, date: e.target.value })}
                />
              </label>
              <label>
                {task.state === 'Selesai'
                  ? 'Tanggal selesai'
                  : waiting(task)
                    ? 'Jadwal cek'
                    : 'Tenggat'}
                <input
                  type="date"
                  required={task.state === 'Selesai'}
                  value={task.state === 'Selesai' ? task.done || '' : task.due}
                  onChange={(e) =>
                    edit({ ...task, [task.state === 'Selesai' ? 'done' : 'due']: e.target.value })
                  }
                />
              </label>
            </div>
            <label>
              PIC atau pihak yang ditunggu
              <input
                value={task.person}
                onChange={(e) => edit({ ...task, person: e.target.value })}
              />
            </label>
            <label className="flex">
              <input
                type="checkbox"
                checked={!!task.important}
                onChange={(e) => edit({ ...task, important: e.target.checked })}
              />
              Berdampak besar
            </label>
            <label className="flex">
              <input
                type="checkbox"
                checked={!!task.weekly}
                onChange={(e) => edit({ ...task, weekly: e.target.checked })}
              />
              Ulangi 7 hari setelah selesai
            </label>
            {task.log && (
              <details>
                <summary>Riwayat tugas</summary>
                {task.log.map((s, i) => (
                  <p key={i}>{s}</p>
                ))}
              </details>
            )}
            {notes.some((n) => n.id === task.source) && (
              <button type="button" onClick={() => source(task)}>
                <Link2 />
                Lihat sumber
              </button>
            )}
            <button className="primary" disabled={!task.text.trim()}>
              <Check />
              Simpan tugas
            </button>
          </form>
        ),
        'Impor TXT': (
          <div className="stack">
            <p>
              {unique.length} baru · {pending.length - unique.length} duplikat · {errors} gagal.
              Tanggal kosong bisa diisi nanti. Periksa data sensitif sebelum menyimpan.
            </p>
            {pending.map((n, i) => (
              <details key={n.id}>
                <summary>
                  {duplicate(n, i) ? 'Duplikat · ' : ''}
                  {n.source} · {fmt(n.date)}
                </summary>
                <input
                  type="date"
                  value={n.date}
                  onChange={(e) =>
                    stage(pending.map((x) => (x === n ? { ...n, date: e.target.value } : x)))
                  }
                />
                <textarea
                  value={n.body}
                  onChange={(e) =>
                    stage(pending.map((x) => (x === n ? { ...n, body: e.target.value } : x)))
                  }
                />
                <button onClick={() => stage(pending.filter((x) => x !== n))}>Lewati</button>
              </details>
            ))}
            <button
              className="primary"
              disabled={!unique.length}
              onClick={() => {
                update({ notes: [...unique, ...data.notes] })
                stage([])
                library('Semua proyek', 'Impor')
              }}
            >
              Impor {unique.length} catatan
            </button>
          </div>
        ),
        Pulihkan: restore && (
          <div className="stack">
            <p>
              Ganti isi jurnal dengan {restore.notes.length} catatan, {restore.tasks.length} tugas,
              dan {restore.reports.length} laporan? Salinan lama akan diunduh terlebih dahulu.
            </p>
            <button
              className="primary"
              onClick={() => {
                backup(data)
                update(restore)
                prepare(undefined)
                go(today)
              }}
            >
              Cadangkan dan pulihkan
            </button>
          </div>
        ),
      }
  const controls = (
    <>
      <input
        hidden
        ref={file}
        type="file"
        accept=".txt"
        multiple
        onChange={(e) => {
          importFiles(Array.from(e.target.files || []))
          e.target.value = ''
        }}
      />
      <input
        hidden
        ref={json}
        type="file"
        accept=".json"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            const x = JSON.parse(await f.text())
            if (x.version !== 1 || !valid(x.data)) throw Error()
            prepare(x.data)
            show('Pulihkan')
          } catch {
            notify('Format cadangan tidak sesuai')
          }
        }}
      />
      {modal && (
        <Modal key={modal} title={modal} close={close}>
          {dialogs[modal]}
        </Modal>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  )
  if (launch)
    return (
      <>
        {controls}
        <Landing
          start={() => {
            history.replaceState(null, '', '/')
            go(today)
          }}
          upload={() => file.current?.click()}
        />
      </>
    )
  const navigation = (i: number, mobile = false) => {
    return (
      <button
        key={i}
        aria-current={page === i ? 'page' : undefined}
        aria-label={pages[i]}
        className={page === i && (i !== 2 || tag === 'Semua proyek') ? 'active' : ''}
        onClick={() => (i === 2 ? library() : i === 0 ? go(today) : nav(i))}
      >
        <DockIcon index={i} />
        <span>{mobile && i === 2 ? 'Arsip' : mobile && i === 3 ? 'Tugas' : pages[i]}</span>
        {i === 2 && <small>{notes.length}</small>}
        {i === 3 && opened.length > 0 && <small>{opened.length}</small>}
      </button>
    )
  }
  if (atWelcome) {
    return (
      <Welcome
        profile={data.profile || { name: ownerName, bio: '', city: '', birthday: '', photo: '' }}
        openJournal={() => {
          history.replaceState(null, '', location.pathname + location.search)
          setWelcome(false)
        }}
      />
    )
  }
  return (
    <div
      className={'shell ' + (focus ? 'focus ' : '') + (menu ? 'menu ' : '') + (slim ? 'slim' : '')}
    >
      {controls}
      {menu && <button aria-label="Tutup menu" className="scrim" onClick={() => toggle(false)} />}
      <aside>
        <div className="brand">
          <a className="journalBrand" href="#sambutan" aria-label="Beranda jurnal" onClick={(e) => {
            e.preventDefault()
            history.pushState(null, '', '#sambutan')
            setWelcome(true)
            toggle(false)
          }}>
            <img src="/icon.svg" alt="" width="36" /> Journal
          </a>
          <button className="mobile" onClick={() => toggle(false)}>
            <X />
          </button>
        </div>
        <nav>{[0, 1, 2, 3, 4].map((i) => navigation(i))}</nav>
        <div className="rule" />
        <div className="caption">PROYEK</div>
        <nav className="projects">
          {tags.slice(0, 6).map((t, i) => (
            <button
              key={t}
              className={page === 2 && tag === t ? 'active' : ''}
              onClick={() => library(t)}
            >
              <i style={{ background: color[i] }} />
              {t}
              <small>{notes.filter((n) => n.tag === t).length}</small>
            </button>
          ))}
        </nav>
        <div className="push" />
        <div className="asidefoot">
          {navigation(5)}
          <button className="profile" aria-label="Edit profil" onClick={editProfile}>
            <Avatar name={ownerName} photo={data.profile?.photo} />
            <div>
              <strong>{ownerName}</strong>
              <small>Edit profil</small>
            </div>
          </button>
        </div>
      </aside>
      <main>
        <header>
          <div className="flex">
            <button aria-label="Menu" className="mobile" onClick={() => toggle(true)}>
              <Menu />
            </button>
            <a className="mobile journalBrand mobileBrand" href="#sambutan" aria-label="Beranda jurnal" onClick={(e) => {
              e.preventDefault()
              history.pushState(null, '', '#sambutan')
              setWelcome(true)
            }}><img src="/icon.svg" alt="" width="28" height="28" /></a>
            <button className="wide" aria-label="Panel samping" onClick={() => collapse(!slim)}>
              <PanelLeft />
            </button>
            <span className="divider" />
            <strong>{pages[page]}</strong>
            <DashboardClock />
          </div>
          <div className="flex actions">
            {page === 0 && date !== today && (
              <button className="mobile goToday" onClick={() => go(today)}>
                Hari ini
              </button>
            )}
            <button className="find" onClick={find} title="Cari semua catatan">
              <Search />
              <span>Cari semua catatan</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className={
                'save ' + (saved === 'Versi bentrok' || saved === 'Gagal simpan' ? 'danger' : '')
              }
              title={saved}
              onClick={() => show('Status penyimpanan')}
            >
              {saved === 'Tersimpan' ? <CloudCheck /> : <CloudOff />}
              <span>{saved}</span>
            </button>
            <button title="Ganti tema" onClick={() => shade(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </header>
        {onlineJournal && !['Tersimpan', 'Menyimpan…'].includes(saved) && (
          <button className="syncAlert" onClick={() => show('Status penyimpanan')}>
            {saved} · Periksa sinkronisasi
          </button>
        )}
        <div className="content" key={page} data-direction={direction}>
          {page === 0 ? (
            journal
          ) : page === 1 ? (
            <div className="stack">
              <div className="line wrap calendarTop">
                <h1>Kalender</h1>
                <input
                  type="date"
                  aria-label="Lompat tanggal"
                  value={date}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                />
                <button className="soft" onClick={() => setDate(today)}>
                  Hari ini
                </button>
              </div>
              <Calendar date={date} notes={notes} go={setDate} />
              <div className="card pad">
                <div className="line wrap">
                  <h2>{full(date)}</h2>
                  <button className="primary" onClick={() => create(date)}>
                    <Plus />
                    Catatan baru
                  </button>
                </div>
                {dayNotes.map((n) => noteRow(n))}
                {!dayNotes.length && <p>Belum ada catatan pada tanggal ini.</p>}
              </div>
              <button onClick={() => library('Semua proyek', 'Belum bertanggal')}>
                Belum bertanggal ({notes.filter((n) => !n.date).length})
              </button>
            </div>
          ) : page === 2 ? (
            libraryView
          ) : page === 3 ? (
            taskView
          ) : page === 4 ? (
            <Review
              data={data}
              notes={notes}
              tasks={sharedTasks}
              date={date}
              open={open}
              update={update}
              source={source}
              book={exportBook}
              notify={notify}
            />
          ) : (
            settings
          )}
        </div>
      </main>
      <nav className="bottom" aria-label="Navigasi utama">
        {compact && page < 5 && (
          <div className="lensTrack" aria-hidden="true">
            <div
              className="lens"
              style={{ transform: 'translate3d(' + position(page) * 100 + '%, 0, 0)' }}
            >
              <i key={page} />
            </div>
          </div>
        )}
        {dock.map((i) => navigation(i, true))}
      </nav>
    </div>
  )
}
const root = createRoot(document.getElementById('root')!)
async function signedIn() {
  const initial = await loadCloud()
  root.render(<MotionConfig reducedMotion="user"><App initial={initial} /></MotionConfig>)
}
async function boot() {
  if (!onlineJournal) return load()
  window.addEventListener('locked', () => root.render(<Login onSignedIn={signedIn} />))
  const res = await session()
  if (res.status === 401) {
    root.render(<Login onSignedIn={signedIn} />)
    return
  }
  if (!res.ok) throw Error('Login belum tersedia.')
  return await loadCloud()
}
boot()
  .then(
    (initial) =>
      initial &&
      root.render(
        <MotionConfig reducedMotion="user">
          <App initial={initial} />
        </MotionConfig>,
      ),
  )
  .catch((e) =>
    root.render(
      <div className="pad">
        <h2>Jurnal belum terbuka</h2>
        <p>{String(e)}</p>
        <button className="primary" onClick={() => location.reload()}>
          Coba lagi
        </button>
      </div>,
    ),
  )
