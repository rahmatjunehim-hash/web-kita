import { useSyncExternalStore } from 'react'
import { dayPeriod, iso } from './core'

const listeners = new Set<() => void>()
let timer: number
function refresh() {
  clearTimeout(timer)
  listeners.forEach((notify) => notify())
  if (!document.hidden && listeners.size)
    timer = window.setTimeout(refresh, 60000 - (Date.now() % 60000) + 30)
}
function subscribe(notify: () => void) {
  listeners.add(notify)
  if (listeners.size === 1) {
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('focus', refresh)
    refresh()
  }
  return () => {
    listeners.delete(notify)
    if (listeners.size) return
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('pageshow', refresh)
    window.removeEventListener('focus', refresh)
  }
}
// Primitive snapshots keep clock ticks from re-rendering the editor.
export const usePeriod = () =>
  useSyncExternalStore(subscribe, () => dayPeriod(new Date().getHours()))
export const useToday = () => useSyncExternalStore(subscribe, () => iso())
