import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { CloudSun, CloudRain, Cloud, MapPin, X, Droplets, Wind, ChevronRight } from 'lucide-react'

const labels = {
  none: 'Sesuai waktu',
  clear: 'Cerah',
  cloudy: 'Berawan',
  overcast: 'Mendung',
  rain: 'Hujan',
}
type Kind = keyof typeof labels
type Sky = {
  kind: Kind
  paused: boolean
  device: boolean
  busy: boolean
  source: string
  message: string
  updated: number
  city: string
  temperature?: number
  humidity?: number
  wind?: number
}
let sky: Sky = {
  kind: 'none',
  paused: false,
  device: localStorage.weatherDevice === 'on',
  busy: false,
  source: '',
  message: '',
  updated: 0,
  city: '',
}
const listeners = new Set<() => void>()
function change(patch: Partial<Sky>) {
  sky = { ...sky, ...patch }
  listeners.forEach((fn) => fn())
}
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export const useSky = () => useSyncExternalStore(subscribe, () => sky)
window.addEventListener('storage', (e) => {
  if (e.key === 'weatherDevice') refresh(e.newValue === 'on')
})
let refresh: (device?: boolean) => void = () => {}
const interval = 900000
function locate() {
  return new Promise<number[]>((resolve, reject) => {
    if (!navigator.geolocation) return reject()
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.latitude, coords.longitude].map((n) => Number(n.toFixed(2)))),
      reject,
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 },
    )
  })
}
async function request(body?: object) {
  const res = await fetch('/api/weather', {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Journal': '1', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(13000),
  })
  if (res.status === 422) throw Error('city')
  if (!res.ok) throw Error('unavailable')
  const result = await res.json()
  if (!Object.hasOwn(labels, result.kind)) throw Error('invalid')
  return result as { kind: Kind; updated?: number; temperature?: number; humidity?: number; wind?: number }
}

// Only a preference is saved here. The browser provides a fresh position on each update.
export function useWeather(city?: string, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    if (city !== undefined) change({ city: city.trim() })
    let timer = 0,
      seq = 0,
      last = 0
    async function load(device = sky.device, force = false) {
      const tick = ++seq
      clearTimeout(timer)
      const cacheKey = 'journal-weather-v2:' + (device ? 'device' : city || 'saved')
      try {
        const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null')
        if (cached && Object.hasOwn(labels, cached.kind) && Number.isFinite(cached.temperature) &&
            Date.now() - cached.updated >= 0 && Date.now() - cached.updated < interval) {
          change({ ...cached, city: city?.trim() || sky.city, busy: false, device, message: '' })
          if (!force) {
            last = cached.updated
            timer = window.setTimeout(resume, interval - (Date.now() - last) + 50)
            return
          }
        }
      } catch {}
      change({ busy: true, device, message: '' })
      let message = ''
      try {
        let location: number[] | undefined
        if (device) {
          try {
            location = await locate()
          } catch (e) {
            if (tick !== seq) return
            message = 'Lokasi tidak tersedia. Cek izin lokasi di browser atau gunakan kota profil.'
            if ((e as GeolocationPositionError)?.code === 1) {
              localStorage.removeItem('weatherDevice')
              change({ device: false })
            }
          }
        }
        if (tick !== seq) return
        const body = location ? { location } : city === undefined ? undefined : { city }
        const result = await request(body)
        if (tick !== seq) return
        change({
          kind: result.kind,
          temperature: result.temperature,
          humidity: result.humidity,
          wind: result.wind,
          updated: result.updated || 0,
          message,
          source:
            result.kind === 'none' ? '' : location ? 'Lokasi perangkat' : city || 'Kota profil',
        })
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({
            ...result, source: sky.source,
          }))
        } catch {}
      } catch (e) {
        if (tick !== seq) return
        change({
          kind: 'none',
          temperature: undefined,
          humidity: undefined,
          wind: undefined,
          updated: 0,
          source: '',
          message:
            (e as Error).message === 'city'
              ? 'Kota belum ditemukan. Coba nama kota saja.'
              : 'Cuaca belum tersedia. Latar sementara mengikuti waktu.',
        })
      } finally {
        if (tick === seq) {
          last = Date.now()
          change({ busy: false })
          timer = window.setTimeout(resume, interval + 50)
        }
      }
    }
    function resume() {
      if (!document.hidden && Date.now() - last >= interval && !sky.busy) void load()
    }
    refresh = (device) => {
      void load(device, true)
    }
    void load()
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    const reconnect = () => {
      if (!sky.busy && !document.hidden) void load()
    }
    window.addEventListener('online', reconnect)
    return () => {
      seq++
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
      window.removeEventListener('online', reconnect)
    }
  }, [city, enabled])
}
export function SceneControls({ settings = false, showLocation = false, card = false }: { settings?: boolean; showLocation?: boolean; card?: boolean }) {
  const s = useSky()
  const modal = useRef<HTMLDialogElement>(null)
  const Icon = s.kind === 'rain' ? CloudRain : s.kind === 'overcast' ? Cloud : CloudSun
  const title = s.busy ? 'Memeriksa cuaca…' : labels[s.kind]
  return (
    <>
      {card ? <button className="weatherCard" type="button" aria-label="Cuaca dan lokasi" onClick={() => modal.current?.showModal()}>
        <span className="weatherCardPlace"><MapPin />{s.source === 'Lokasi perangkat' ? 'Lokasi perangkat' : s.city || 'Pilih lokasi'}<ChevronRight /></span>
        <span className="weatherCardMain">
          <span className={'weatherSculpture ' + s.kind} aria-hidden="true">
            {(s.kind === 'clear' || s.kind === 'cloudy') && <i className="weatherSun" />}
            {s.kind !== 'clear' && <i className="weatherCloud" />}
            {s.kind === 'rain' && <span className="weatherDrops"><i /><i /><i /></span>}
          </span>
          <span><strong>{Number.isFinite(s.temperature) ? s.temperature!.toFixed(1) + '°C' : '—°C'}</strong><small>{s.busy ? 'Memperbarui…' : s.kind === 'none' ? 'Cuaca belum tersedia' : labels[s.kind]}</small></span>
        </span>
        <span className="weatherCardStats">
          <span><Droplets /><span><b>{s.humidity ?? '—'}%</b><small>Kelembapan</small></span></span>
          <span><Wind /><span><b>{s.wind ?? '—'} km/j</b><small>Angin</small></span></span>
        </span>
        <span className="weatherCardSource">Open-Meteo{s.updated ? ' · ' + new Date(s.updated).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
      </button> : <button
        type="button"
        className="weatherButton"
        title={title}
        aria-label="Cuaca dan lokasi"
        onClick={() => modal.current?.showModal()}
      >
        <Icon />
        <span>{settings ? 'Cuaca dan lokasi' : title}</span>
      </button>}
      {showLocation && !card && (
        <span className="weatherLocation" title={s.city ? 'Kota profil · ' + s.city : s.source || 'Kota belum diisi'}>
          <MapPin aria-hidden="true" />
          {s.city || (s.source === 'Lokasi perangkat' ? 'Lokasi perangkat' : 'Kota belum diisi')}
        </span>
      )}
      {createPortal(
        <dialog
          className="weatherSheet"
          ref={modal}
          aria-label="Cuaca dan lokasi"
          onClick={(e) => {
            if (e.target === modal.current) modal.current.close()
          }}
        >
          <div className="pad stack">
            <div className="line">
              <h2>Cuaca dan lokasi</h2>
              <button aria-label="Tutup cuaca" onClick={() => modal.current?.close()}>
                <X />
              </button>
            </div>
            <div className="weatherNow" role="status">
              <Icon />
              <div>
                <strong>{title}</strong>
                <small>
                  {s.source || 'Jam perangkat'}
                  {s.updated > 0
                    ? ' · ' +
                      new Date(s.updated).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : ''}
                </small>
              </div>
            </div>
            {s.message && <p role="alert">{s.message}</p>}
            <p>
              Izinkan lokasi agar cuaca mengikuti perjalananmu. Posisi dibulatkan ke dua desimal
              sebelum dikirim untuk prakiraan. Jurnal tidak menyimpan riwayat lokasi.
            </p>
            <button
              className="primary"
              disabled={s.busy}
              onClick={() => {
                localStorage.weatherDevice = 'on'
                refresh(true)
              }}
            >
              <MapPin />
              {s.device ? 'Perbarui lokasi' : 'Gunakan lokasi'}
            </button>
            {s.device && (
              <button
                className="soft"
                onClick={() => {
                  localStorage.removeItem('weatherDevice')
                  refresh(false)
                }}
              >
                Matikan lokasi otomatis
              </button>
            )}
            <small>
              Tanpa lokasi, isi Kota di Edit profil. Jika kosong, latar mengikuti jam. Cuaca
              diperbarui tiap 15 menit saat halaman aktif.
            </small>
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Data cuaca dari Open-Meteo ↗
            </a>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  )
}
