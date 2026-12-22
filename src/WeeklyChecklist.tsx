import { useEffect, useRef, useState } from 'react'
import { CalendarCheck, ChevronLeft, ChevronRight, ListChecks } from 'lucide-react'
import { fmt, full, monday, shift, title, type Data, type Note, type Task } from './core'
import { useToday } from './localTime'
import { daysUntilWeekEnd, reviewChecks, reviewed, weekEnd } from './weekly'

function CheckBox({ checked, partial = false, label, change }: {
  checked: boolean
  partial?: boolean
  label: string
  change: (checked: boolean) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (ref.current) ref.current.indeterminate = partial }, [partial])
  return <input ref={ref} type="checkbox" checked={checked} aria-label={label} onChange={(e) => change(e.target.checked)} />
}

export function WeeklyChecklist({ data, notes, tasks, update, open }: {
  data: Data
  notes: Note[]
  tasks: Task[]
  update: (p: Partial<Data>) => void
  open: (n: Note) => void
}) {
  const today = useToday()
  const currentWeek = monday(today)
  const [week, setWeek] = useState(currentWeek)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    if (!data.reviewStart) update({ reviewStart: currentWeek })
  }, [data.reviewStart, currentWeek])
  const end = weekEnd(week)
  const entries = notes.filter((n) => n.date >= week && n.date <= end && !n.deleted)
  const complete = entries.filter((n) => reviewed(n, data)).length
  const groups = [...new Set(entries.map((n) => n.date))].sort().map((date) => ({
    date, notes: entries.filter((n) => n.date === date),
  }))
  const setChecks = (ns: Note[], checked: boolean) => update({ weeklyChecks: reviewChecks(ns, data, checked) })
  const remaining = daysUntilWeekEnd(today)
  const currentPending = notes.filter((n) => n.date >= currentWeek && n.date <= weekEnd(today) && !reviewed(n, data)).length
  const overdue = notes.filter((n) => n.date && n.date < currentWeek && !reviewed(n, data)).length
  const dueTasks = tasks.filter((t) => ['Terbuka', 'Menunggu', 'Terhambat'].includes(t.state) && t.due && t.due <= shift(today, 3))
  const reminder = overdue > 0 ? overdue + ' catatan minggu lalu belum ditinjau'
    : remaining <= 3 ? (remaining === 0 ? 'Hari terakhir review mingguan' : 'H-' + remaining + ' menuju review mingguan') + ' · ' + currentPending + ' catatan belum ditinjau'
    : 'Review mingguan · ' + currentPending + ' catatan belum ditinjau'
  return (
    <section className="card weeklyPanel">
      <button className="weeklyToggle" aria-expanded={expanded} aria-controls="weekly-body" onClick={() => setExpanded(!expanded)}>
        <span className="weeklyIcon"><CalendarCheck /></span>
        <span><strong>Pengingat mingguan</strong><small>{reminder}{dueTasks.length ? ' · ' + dueTasks.length + ' tugas perlu diperhatikan' : ''}</small></span>
        <ChevronRight className={expanded ? 'turned' : ''} />
      </button>
      {expanded && <div id="weekly-body" className="weeklyBody">
        <div className="weeklyPeriod">
          <button aria-label="Minggu sebelumnya" onClick={() => setWeek(shift(week, -7))}><ChevronLeft /></button>
          <strong>{fmt(week)} – {fmt(end)}</strong>
          <button aria-label="Minggu berikutnya" disabled={week >= currentWeek} onClick={() => setWeek(shift(week, 7))}><ChevronRight /></button>
        </div>
        <p>{complete} dari {entries.length} catatan ditinjau · Batas review {full(end)}</p>
        {entries.length > 0 && <label className="weeklyCheckAll">
          <CheckBox checked={complete === entries.length} partial={complete > 0 && complete < entries.length}
            label="Tandai semua catatan minggu ini" change={(v) => setChecks(entries, v)} />
          Tandai semua catatan
        </label>}
        {groups.map((group) => {
          const count = group.notes.filter((n) => reviewed(n, data)).length
          return <fieldset className="weeklyGroup" key={group.date}>
            <legend>{full(group.date)}</legend>
            <label className="weeklyCheckAll">
              <CheckBox checked={count === group.notes.length} partial={count > 0 && count < group.notes.length}
                label={'Tandai semua ' + full(group.date)} change={(v) => setChecks(group.notes, v)} />
              Tandai satu bagian
            </label>
            {group.notes.map((n) => <div className="weeklyNote" key={n.id}>
              <label><CheckBox checked={reviewed(n, data)} label={'Tinjau ' + title(n)} change={(v) => setChecks([n], v)} />{title(n)}</label>
              <button onClick={() => open(n)} aria-label={'Buka ' + title(n)}>Buka</button>
            </div>)}
          </fieldset>
        })}
        {!entries.length && <p>Belum ada catatan pada minggu ini.</p>}
        {dueTasks.length > 0 && <div className="weeklyTasks"><ListChecks /><span>Tugas terlambat atau jatuh tempo dalam 3 hari</span>
          <ul>{dueTasks.map((t) => <li key={t.id}>{t.text} · {fmt(t.due)}</li>)}</ul>
        </div>}
      </div>}
    </section>
  )
}
