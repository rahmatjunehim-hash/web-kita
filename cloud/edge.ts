// The only client of this function is the trusted journal server.
import { timingSafeEqual } from 'node:crypto'
const fingerprint = 'DEPLOYMENT_FINGERPRINT'
const enc = new TextEncoder()
const reply = (code: number, obj: unknown = {}) =>
  new Response(JSON.stringify(obj), {
    status: code,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
  })
Deno.serve(async (req) => {
  const token = req.headers.get('x-iseeyou-key')
  if (!token || token.length !== 64) return reply(401)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(token)))
  const hash = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
  if (fingerprint.length !== 64 || !timingSafeEqual(enc.encode(hash), enc.encode(fingerprint)))
    return reply(401)
  const base = Deno.env.get('SUPABASE_URL'),
    secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!secret || !base) return reply(503)
  const headers = {
    apikey: secret,
    Authorization: 'Bearer ' + secret,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }
  const url = base + '/rest/v1/iseeyou_journal?'
  try {
    if (req.method === 'GET') {
      const only = new URL(req.url).searchParams.get('head') === '1'
      const r = await fetch(url + 'id=eq.1&select=' + (only ? 'rev' : 'rev,data'), { headers })
      if (!r.ok) return reply(503)
      const [item] = await r.json()
      return item ? reply(200, item) : reply(404)
    }
    if (req.method !== 'PUT') return reply(405)
    const { rev, data } = await req.json()
    if (
      !Number.isSafeInteger(rev) ||
      rev < 0 ||
      !Array.isArray(data?.notes) ||
      !Array.isArray(data?.tasks) ||
      !Array.isArray(data?.reports)
    )
      return reply(400)
    const r = await fetch(url + (rev === 0 ? 'select=rev' : 'id=eq.1&rev=eq.' + rev + '&select=rev'), {
      method: rev === 0 ? 'POST' : 'PATCH',
      headers,
      body: JSON.stringify(rev === 0 ? { id: 1, rev: 1, data } : { rev: rev + 1, data }),
    })
    if (!r.ok) return reply(r.status === 409 ? 409 : 503)
    const [item] = await r.json()
    return item ? reply(200, item) : reply(409)
  } catch {
    return reply(503)
  }
})
