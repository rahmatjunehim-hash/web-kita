import { monday, shift, type Note, type Data } from './core.ts'

export const weekEnd = (day: string) => shift(monday(day), 6)
export function daysUntilWeekEnd(day: string) {
  const noon = (s: string) => Date.parse(s + 'T12:00:00')
  return Math.round((noon(weekEnd(day)) - noon(day)) / 86400000)
}
export function reviewed(note: Note, data: Data) {
  const value = data.weeklyChecks?.[note.id]
  if (value !== undefined) return value === String(note.updated || 0)
  return !!data.reviewStart && !!note.date && note.date < data.reviewStart
}
export function reviewChecks(notes: Note[], data: Data, checked: boolean) {
  const checks = { ...data.weeklyChecks }
  for (const n of notes) checks[n.id] = checked ? String(n.updated || 0) : '-'
  return checks
}
