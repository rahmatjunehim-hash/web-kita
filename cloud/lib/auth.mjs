import { scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { SignJWT, jwtVerify } from 'jose'
const derive = promisify(scrypt)
const local = process.env.JOURNAL_LOOPBACK === '1' && !process.env.VERCEL
const cookie = local ? 'iseeyou_laptop' : '__Host-iseeyou'
const audience = local ? 'iseeyou-laptop' : 'iseeyou'
const lifetime = 60 * 60 * 24 * 7
const key = () => {
  const value = process.env.JOURNAL_SESSION
  if (!value || value.length < 48) throw Error('Unavailable')
  return new TextEncoder().encode(value)
}
export function guard(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0')
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  return (
    req.headers['x-journal'] === '1' &&
    (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin') &&
    (!req.headers.origin ||
      req.headers.origin === (local ? 'http://' : 'https://') + req.headers.host) &&
    (req.method === 'GET' || req.headers['content-type']?.split(';')[0] === 'application/json')
  )
}
export async function verify(pass) {
  const [salt, hash] = (process.env.JOURNAL_VERIFIER || '').split(':')
  if (!salt || !hash || hash.length !== 128 || typeof pass !== 'string' || pass.length > 150)
    return false
  const actual = await derive(pass, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 })
  return timingSafeEqual(actual, Buffer.from(hash, 'hex'))
}
export async function setSession(res, enabled) {
  const token = enabled
    ? await new SignJWT({})
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject('owner')
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime('7d')
        .sign(key())
    : ''
  res.setHeader(
    'Set-Cookie',
    cookie +
      '=' +
      token +
      '; Max-Age=' +
      (enabled ? lifetime : 0) +
      '; Path=/; ' +
      (local ? '' : 'Secure; ') +
      'HttpOnly; SameSite=Strict',
  )
}
export async function authorized(req) {
  const token = req.headers.cookie
    ?.split(/;\s*/)
    .find((s) => s.startsWith(cookie + '='))
    ?.slice(cookie.length + 1)
  if (!token) return false
  try {
    const { payload } = await jwtVerify(token, key(), {
      audience,
      algorithms: ['HS256'],
      subject: 'owner',
      maxTokenAge: '7d',
    })
    return !!payload.exp
  } catch {
    return false
  }
}
export function end(res, code, data = {}) {
  res.statusCode = code
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}
