import { createHash } from 'node:crypto'
import { EncryptJWT, jwtDecrypt } from 'jose'
import { authorized, end, guard } from '../lib/auth.mjs'

const local = process.env.JOURNAL_LOOPBACK === '1' && !process.env.VERCEL
const cookie = local ? 'lake_local' : '__Host-lake'
const key = () => {
  const secret = process.env.JOURNAL_SESSION
  if (!secret || secret.length < 48) throw Error('Missing configuration')
  return createHash('sha256')
    .update('weather-cookie-v1:' + secret)
    .digest()
}
const ttl = 15 * 60 * 1000
const cache = new Map()
async function request(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(5500), redirect: 'error' })
  if (!res.ok) throw Error('Weather unavailable')
  return res.json()
}
const normalized = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/^(kota|kabupaten)\s+/, '')
async function locate(city) {
  const name = normalized(city)
  const query = new URLSearchParams({ name, count: '12', language: 'id' })
  const { results = [] } = await request('https://geocoding-api.open-meteo.com/v1/search?' + query)
  const exact = results.filter((r) => normalized(r.name) === name)
  const match = exact.find((r) => r.country_code === 'ID') || exact[0]
  if (!match || !Number.isFinite(match.latitude) || !Number.isFinite(match.longitude)) return null
  return [match.latitude.toFixed(2), match.longitude.toFixed(2)]
}
function condition(current) {
  const { weather_code: code, precipitation, cloud_cover: cover } = current
  if (![code, precipitation, cover].every(Number.isFinite)) throw Error('Incomplete data')
  if (precipitation > 0 || code >= 51) return 'rain'
  if (code === 3 || code === 45 || code === 48 || cover >= 75) return 'overcast'
  return code === 2 || cover >= 40 ? 'cloudy' : 'clear'
}
async function forecast([latitude, longitude]) {
  const id = latitude + ',' + longitude
  const prior = cache.get(id)
  if (prior && Date.now() - prior.updated < ttl) return prior
  const q = new URLSearchParams({
    latitude,
    longitude,
    current: 'weather_code,precipitation,cloud_cover,temperature_2m,relative_humidity_2m,wind_speed_10m',
  })
  const data = await request('https://api.open-meteo.com/v1/forecast?' + q)
  const value = { kind: condition(data.current), updated: Date.now() }
  for (const [name, field] of Object.entries({ temperature: 'temperature_2m', humidity: 'relative_humidity_2m', wind: 'wind_speed_10m' })) {
    if (Number.isFinite(data.current[field])) value[name] = data.current[field]
  }
  if (cache.size > 50) cache.clear()
  cache.set(id, value)
  return value
}
function remember(res, token = '') {
  res.setHeader(
    'Set-Cookie',
    cookie +
      '=' +
      token +
      '; Path=/; Max-Age=' +
      (token ? 2592000 : 0) +
      '; HttpOnly; SameSite=Strict' +
      (local ? '' : '; Secure'),
  )
}
export default async function weather(req, res) {
  if (!guard(req, res)) return end(res, 403)
  if (!['GET', 'POST'].includes(req.method)) return end(res, 405)
  try {
    const token = req.headers.cookie
      ?.split(/;\s*/)
      .find((s) => s.startsWith(cookie + '='))
      ?.slice(cookie.length + 1)
    let saved
    if (token) {
      try {
        saved = (
          await jwtDecrypt(token, key(), {
            audience: cookie,
            keyManagementAlgorithms: ['dir'],
            contentEncryptionAlgorithms: ['A256GCM'],
          })
        ).payload
      } catch {
        remember(res)
      }
    }
    let coords = saved?.coords
    if (req.method === 'POST') {
      // Browsers can opt in before login. Never persist device coordinates.
      if (Array.isArray(req.body?.location)) {
        const [lat, lon] = req.body.location
        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lon) ||
          Math.abs(lat) > 90 ||
          Math.abs(lon) > 180
        )
          return end(res, 400)
        return end(res, 200, await forecast([lat.toFixed(2), lon.toFixed(2)]))
      }
      if (!(await authorized(req))) return end(res, 401)
      const city = req.body?.city
      if (typeof city !== 'string' || city.length > 80) return end(res, 400)
      if (!city.trim()) {
        remember(res)
        return end(res, 200, { kind: 'none' })
      }
      if (!/^[\p{L}\p{M} .’'-]{2,80}$/u.test(city)) {
        remember(res)
        return end(res, 422)
      }
      if (saved?.city !== city) {
        remember(res)
        coords = await locate(city)
        if (!coords) return end(res, 422)
        // Keep city and coordinates out of anonymous responses and client-side storage.
        remember(
          res,
          await new EncryptJWT({ city, coords })
            .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
            .setAudience(cookie)
            .setExpirationTime('30d')
            .encrypt(key()),
        )
      }
    }
    if (!coords) return end(res, 200, { kind: 'none' })
    return end(res, 200, await forecast(coords))
  } catch {
    return end(res, 503)
  }
}
