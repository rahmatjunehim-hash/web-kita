import { guard, authorized, end } from '../lib/auth.mjs'
import { dbCall } from '../lib/database.mjs'
import { valid } from '../lib/core.mjs'
export default async function journal(req, res) {
  if (!guard(req, res)) return end(res, 403)
  if (!(await authorized(req))) return end(res, 401)
  try {
    if (req.method !== 'PUT' && req.method !== 'GET') return end(res, 405)
    if (req.method === 'PUT') {
      const { rev, data } = req.body || {}
      if (!Number.isSafeInteger(rev) || rev < 1 || !valid(data)) return end(res, 400)
      if (Buffer.byteLength(JSON.stringify(data)) > 3900000) return end(res, 413)
    }
    const result = await dbCall(
      req.method,
      req.method === 'PUT' ? req.body : undefined,
      req.query?.head === '1',
    )
    if (!result.ok) return end(res, result.status === 409 ? 409 : 503)
    return end(res, 200, await result.json())
  } catch {
    return end(res, 503)
  }
}
