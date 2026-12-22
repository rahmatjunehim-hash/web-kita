import type { Data } from './core'
function stable(x: any): any {
  if (Array.isArray(x)) return x.map(stable)
  if (x && typeof x === 'object')
    return Object.fromEntries(
      Object.keys(x)
        .sort()
        .map((k) => [k, stable(x[k])]),
    )
  return x
}
const same = (a: any, b: any) => JSON.stringify(stable(a)) === JSON.stringify(stable(b))
function choose<T>(base: T, local: T, remote: T): T {
  if (same(local, remote) || same(remote, base)) return local
  if (same(local, base)) return remote
  throw Error('Conflict')
}
function entries<T extends { id: string }>(base: T[], local: T[], remote: T[]): T[] {
  const map = (xs: T[]) => new Map(xs.map((x) => [x.id, x]))
  const b = map(base),
    l = map(local),
    r = map(remote)
  const out: T[] = []
  for (const id of new Set([...l.keys(), ...r.keys()])) {
    const entry = choose(b.get(id), l.get(id), r.get(id))
    if (entry) out.push(entry)
  }
  return out
}
// Never silently choose a winner for different edits of the same record.
export function merge(base: Data, local: Data, remote: Data): Data | null {
  try {
    const { notes, tasks, reports, ...other } = base
    const out: Data = {
      ...other,
      notes: entries(notes, local.notes, remote.notes),
      tasks: entries(tasks, local.tasks, remote.tasks),
      reports: entries(reports, local.reports, remote.reports),
    }
    for (const k of [
      'queries',
      'goal',
      'goals',
      'drafts',
      'aliases',
      'lastBackup',
      'profile',
      'reviewStart',
    ] as const)
      Object.assign(out, { [k]: choose(base[k], local[k], remote[k]) })
    const checks: Record<string, string> = {}
    for (const k of new Set([
      ...Object.keys(base.weeklyChecks || {}),
      ...Object.keys(local.weeklyChecks || {}),
      ...Object.keys(remote.weeklyChecks || {}),
    ])) {
      const value = choose(base.weeklyChecks?.[k], local.weeklyChecks?.[k], remote.weeklyChecks?.[k])
      if (value !== undefined) checks[k] = value
    }
    if (Object.keys(checks).length || base.weeklyChecks || local.weeklyChecks || remote.weeklyChecks)
      out.weeklyChecks = checks
    return out
  } catch {
    return null
  }
}
