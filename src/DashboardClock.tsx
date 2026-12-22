import { useEffect, useState } from 'react'

const format = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})
export function DashboardClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer = 0
    const tick = () => {
      clearTimeout(timer)
      setNow(new Date())
      if (!document.hidden) timer = window.setTimeout(tick, 1000 - Date.now() % 1000 + 15)
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('pageshow', tick)
    }
  }, [])
  return <time className="dashboardClock" dateTime={now.toISOString()} aria-label="Waktu lokal" aria-live="off">{format.format(now).replaceAll('.', ':')}</time>
}
