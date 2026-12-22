import { useSky } from './Weather'
import { memo, useLayoutEffect, useRef } from 'react'
import { usePeriod } from './localTime'

// Two tiny repeating textures move independently without a per-star render loop.
function Starfield() {
  return (
    <div className="starfield">
      <i />
      <i />
      <span className="shootingStar" />
    </div>
  )
}

// Stable patterns avoid rebuilding dozens of highlights during editor updates.
function ripples(band: number) {
  return Array.from({ length: 50 }, (_, i) => {
    const y = (i * 37 + band * 11) % 100
    return (
      <path
        key={i}
        d={'M' + ((i * 173 + band * 97) % 1000) + ' ' + y + 'h' + (9 + ((i * 13) % 47) + y * 0.3)}
        stroke={i % 3 === 0 ? '#286f70' : i % 3 === 1 ? '#fff9d2' : '#f5ffef'}
        opacity={0.16 + (i % 5) * 0.065}
        strokeWidth={0.55 + y * 0.009}
      />
    )
  })
}
const currents = [ripples(0), ripples(1)]
// A single silhouette keeps the shore crisp without animating individual trees.
const pines = Array.from({ length: 42 }, (_, i) => {
  const x = i * 7,
    y = 52 + Math.sin(i / 7) * 7 + i * 1.5
  const h = (24 + ((i * 29) % 43)) * (1 - i / 45),
    w = h * 0.19
  return 'M' + x + ' ' + y + 'l' + w + ' ' + -h + ' ' + w + ' ' + h + 'Z'
}).join('')
function Shore({ side }: { side: string }) {
  return (
    <svg className={'shore ' + side} viewBox="0 0 320 138" preserveAspectRatio="none">
      <path d={pines + 'M0 39Q130 69 219 89L320 121H0Z'} />
      <path opacity=".21" d="M0 121h310l-148 6H0ZM0 132h115l56 3H0Z" />
    </svg>
  )
}
function Boat() {
  return (
    <div className="passage">
      <div className="sailer">
        <svg viewBox="0 0 100 110" className="vessel">
          <path fill="#194a49" d="M4 94Q52 99 96 92L79 105H20Z" />
          <path d="M15 98L83 97 77 100H19Z" fill="#36776e" />
          <path d="M50 6V96" stroke="#204f4b" strokeWidth="2.6" />
          <path fill="#fffbe4" d="M46 12Q42 54 8 87L46 88Z" />
          <path fill="#f5d7a0" d="M46 15Q40 64 28 87H8Q37 54 46 15" />
          <path fill="#fff7ce" d="M54 31Q75 54 86 87H54Z" />
          <path fill="#edac72" d="M54 31Q72 64 71 87H86Q75 54 54 31" />
          <path fill="#ce6544" d="M49 6L27 11 49 15Z" />
        </svg>
        <svg className="wake" viewBox="0 0 130 28" fill="none" strokeLinecap="round">
          <path d="M4 4H124M24 11H80M94 11H110M49 18H98" stroke="#fffbdb" strokeWidth="2.5" />
          <path d="M38 7H101M66 14H86M42 23H70" stroke="#29625b" opacity=".6" strokeWidth="3" />
        </svg>
      </div>
    </div>
  )
}
export const Lake = memo(function Lake({ full = false }: { full?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const period = usePeriod()
  const { paused: stopped, kind } = useSky()
  useLayoutEffect(() => {
    const root = ref.current!,
      host = root.parentElement!
    const card = full ? host.querySelector<HTMLElement>(':scope > .card') : null
    const size = () => {
      if (!card) return
      if (matchMedia('(max-width:840px)').matches)
        root.style.setProperty('--horizon', card.offsetTop - 75 + 'px')
      else root.style.removeProperty('--horizon')
    }
    size()
    const observer = new ResizeObserver(size)
    if (card) {
      observer.observe(host)
      observer.observe(card)
    }
    const visible = new IntersectionObserver(([entry]) =>
      root.classList.toggle('sleeping', !entry.isIntersecting),
    )
    visible.observe(root)
    const reset = () => {
      root.style.removeProperty('--wind')
      root.style.removeProperty('--lift')
    }
    let timer = 0
    const move = (e: PointerEvent) => {
      if (stopped) return
      const rect = root.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width,
        y = (e.clientY - rect.top) / rect.height
      root.style.setProperty('--wind', (x - 0.5) * (full ? 36 : 20) + 'px')
      root.style.setProperty('--lift', (y - 0.5) * (full ? 14 : 7) + 'px')
    }
    function splash(e: PointerEvent) {
      if (stopped || (e.target as Element).closest('button,form,dialog,input,a')) return
      move(e)
      const water = root.querySelector<HTMLElement>('.water')!,
        rect = water.getBoundingClientRect()
      const ring = water.querySelector<HTMLElement>('.touchWave')!
      ring.style.left = e.clientX - rect.left + 'px'
      ring.style.top = Math.max(8, e.clientY - rect.top) + 'px'
      ring.getAnimations().forEach((a) => a.cancel())
      ring.animate(
        [
          { transform: 'scale(.14)', opacity: 0.95 },
          { transform: 'scale(1.45)', opacity: 0 },
        ],
        { duration: 1150, easing: 'ease-out' },
      )
    }
    const release = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        clearTimeout(timer)
        timer = window.setTimeout(reset, 850)
      }
    }
    const leave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') reset()
    }
    host.addEventListener('pointermove', move, { passive: true })
    host.addEventListener('pointerdown', splash, { passive: true })
    host.addEventListener('pointerup', release)
    host.addEventListener('pointercancel', release)
    host.addEventListener('pointerleave', leave)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      visible.disconnect()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerdown', splash)
      host.removeEventListener('pointerup', release)
      host.removeEventListener('pointercancel', release)
      host.removeEventListener('pointerleave', leave)
    }
  }, [full, stopped])
  return (
    <div
      ref={ref}
      data-period={period}
      data-weather={kind}
      className={'lakeWorld ' + (full ? 'panorama' : 'scene') + (stopped ? ' still' : '')}
      aria-hidden="true"
    >
      <div className="skyLayer">
        {period === 'malam' && kind !== 'rain' && kind !== 'overcast' && <Starfield />}
        <div className="solar" />
        <div className="cloudBank" />
        <div className="cloudBank far" />
        <div className="ridges" />
        <div className="birds">
          {[
            [2, 42, 1.05],
            [26, 8, 0.82],
            [41, 67, 0.6],
            [65, 35, 0.74],
            [85, 58, 0.47],
          ].map(([x, y, s], i) => (
            <div
              key={i}
              style={{
                left: x + '%',
                top: y + '%',
                width: s * 17 + '%',
                animationDelay: -i * 0.7 + 's',
              }}
            >
              <svg
                viewBox="0 0 52 22"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              >
                <path style={{ animationDelay: -i * 0.4 + 's' }} d="M26 15 Q14 3 2 6" />
                <path style={{ animationDelay: -i * 0.4 + 's' }} d="M26 15 Q36 3 50 6" />
              </svg>
            </div>
          ))}
        </div>
      </div>
      <div className="water">
        {currents.map((paths, i) => (
          <svg key={i} className="currentBand" viewBox="0 0 1000 100" preserveAspectRatio="none">
            {paths}
          </svg>
        ))}
        <div className="sunTrail" />
        <div className="touchWave" />
        {kind === 'rain' && (
          <div className="rainRings">
            {Array.from({ length: 12 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37 + 4) % 96) + '%',
                  top: ((i * 23 + 13) % 88) + '%',
                  animationDelay: -(i * 0.37) + 's',
                }}
              />
            ))}
          </div>
        )}
      </div>
      <Shore side="west" />
      <Shore side="east" />
      <Boat />
      {kind === 'rain' && (
        <div className="rainfall">
          <i />
          <i />
        </div>
      )}
    </div>
  )
})
