import { guard, authorized, verify, setSession, end } from '../lib/auth.mjs'
const failures = new Map()
export default async function session(req, res) {
  if (!guard(req, res)) return end(res, 403)
  try {
    if (req.method === 'GET') return end(res, (await authorized(req)) ? 200 : 401)
    if (req.method === 'DELETE') {
      await setSession(res, false)
      return end(res, 200)
    }
    if (req.method !== 'POST') return end(res, 405)
    const ip = req.headers['x-real-ip'] || 'local'
    for (const [k, v] of failures) if (v.until < Date.now()) failures.delete(k)
    const counter = failures.get(ip) || { count: 0, until: Date.now() + 60000 }
    if (counter.count >= 6) return end(res, 429)
    counter.count++
    failures.set(ip, counter)
    if (!(await verify(req.body?.password))) return end(res, 401)
    failures.delete(ip)
    await setSession(res, true)
    return end(res, 200)
  } catch {
    return end(res, 503)
  }
}
