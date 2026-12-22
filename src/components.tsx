import { SceneControls, useSky } from './Weather'
import { Lake } from './Lake'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  Plus,
  ArrowRight,
  CalendarDays,
  FileUp,
} from 'lucide-react'
import { fmt, iso, shift, monday, type Note } from './core'
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    let d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onMouseDown={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="pad">
        <div className="line">
          <h2>{title}</h2>
          <button aria-label="Tutup" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
export function Calendar({
  date,
  notes,
  go,
  mini = false,
}: {
  date: string
  notes: Note[]
  go: (d: string) => void
  mini?: boolean
}) {
  const [base, set] = useState(date.slice(0, 7) + '-01')
  useEffect(() => set(date.slice(0, 7) + '-01'), [date])
  const start = monday(base),
    move = (i: number) => set(shift(base, i < 0 ? -1 : 32).slice(0, 7) + '-01')
  return (
    <div className={'calendar ' + (mini ? 'mini' : 'card pad')}>
      <div className="line">
        <h3>{fmt(base, { month: 'long', year: 'numeric' })}</h3>
        <div className="flex">
          <button aria-label="Bulan sebelumnya" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Bulan berikutnya" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="grid7">
        {days.map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: 42 }, (_, i) => {
          const day = shift(start, i),
            ns = notes.filter((n) => n.date === day)
          return (
            <button
              key={day}
              title={fmt(day) + ' · ' + ns.length + ' catatan'}
              onClick={() => go(day)}
              className={
                (day === date ? 'chosen ' : day === iso() ? 'current ' : '') +
                (day.slice(0, 7) !== base.slice(0, 7) ? 'other' : '')
              }
            >
              <span>{Number(day.slice(-2))}</span>
              {ns.length > 0 && (mini ? <i /> : <small>{ns.length} catatan</small>)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
export function Scenery({ children, animate = false }: { children: ReactNode; animate?: boolean }) {
  const { paused } = useSky()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // On phones the page transition already moves the scene. Avoid loading a scroll engine on tap.
    if (
      !animate ||
      paused ||
      matchMedia('(max-width: 840px), (prefers-reduced-motion: reduce)').matches
    )
      return
    let ctx: any,
      alive = true
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (!alive) return
        gsap.registerPlugin(ScrollTrigger)
        ctx = gsap.context(() => {
          gsap.fromTo(
            '.scene',
            { yPercent: -3 },
            { yPercent: 3, ease: 'none', scrollTrigger: { trigger: ref.current, scrub: true } },
          )
          gsap.from('.scene', { opacity: 0.45, duration: 0.48 })
        }, ref)
      },
    )
    return () => {
      alive = false
      ctx?.revert()
    }
  }, [animate, paused])
  return (
    <div className="banner" ref={ref}>
      <Lake />
      <div className="skyControls">
        <SceneControls showLocation />
      </div>
      <div className="inside">{children}</div>
    </div>
  )
}
export function Landing({ start, upload }: { start: () => void; upload: () => void }) {
  return (
    <div className="landing">
      <div className="line">
        <div className="brand">
          <img width="40" src="/icon.svg" alt="" />
          Iseeyou
        </div>
        <button onClick={start}>
          Buka jurnal <ArrowRight />
        </button>
      </div>
      <Scenery animate>
        <div className="eyebrow">
          <BookOpen /> Jurnal pribadi
        </div>
        <h1>
          Dari catatan Senin
          <br />
          ke laporan Sabtu.
        </h1>
        <p>
          Tulis sekali. Lacak yang tertunda, lalu susun
          <br />
          laporan mingguan dari catatanmu.
        </p>
        <div className="flex wrap">
          <button className="primary" onClick={start}>
            <Plus />
            Mulai menulis
          </button>
          <button onClick={upload}>
            <FileUp />
            Impor TXT
          </button>
        </div>
      </Scenery>
      <div className="examples">
        {[
          [BookOpen, '01 · Catat', '“Tunggu kabar stok frame baru dari gudang.”'],
          [CalendarDays, '02 · Jadwalkan', 'Tandai Menunggu dan tentukan tanggal cek berikutnya.'],
          [ArrowRight, '03 · Evaluasi', 'Lihat hambatan di rekap dan buka kembali sumbernya.'],
        ].map(([Icon, t, v]: any) => (
          <div key={t}>
            <Icon />
            <h2>{t}</h2>
            <p>{v}</p>
          </div>
        ))}
      </div>
      <button className="primary" onClick={start}>
        Buka jurnal saya <ArrowRight />
      </button>
    </div>
  )
}
