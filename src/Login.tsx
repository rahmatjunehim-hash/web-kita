import { useRef, useState } from 'react'
import {
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  BookOpen,
  X,
  ChevronDown,
  Pause,
  Play,
} from 'lucide-react'
import { session } from './cloud'
const guide = [
  [
    'Bagaimana cara masuk?',
    'Gunakan kata sandi pribadi tanpa email. Jika lupa, buka Lihat Login Jurnal.cmd dari folder jurnal di laptop pemilik.',
  ],
  [
    'Di mana catatan lama saya?',
    'Pilih tanggal di Kalender atau buka Semua catatan untuk mencari kata yang kamu ingat.',
  ],
  [
    'Bagaimana melanjutkan tulisan di HP?',
    'Tunggu status Tersimpan sebelum pindah perangkat. Buka jurnal di perangkat lain dan tunggu sebentar di luar kolom edit agar perubahan muncul.',
  ],
  [
    'Bagaimana membuat rekap mingguan?',
    'Buka Rekap dan pilih periode mingguan untuk melihat kembali catatan dan tindak lanjut.',
  ],
  [
    'Bisa dibuka seperti aplikasi?',
    'Di Safari, ketuk Bagikan. Di Chrome, buka menu tiga titik. Pilih Tambahkan ke Layar Utama atau Instal aplikasi.',
  ],
]
export function Login() {
  const help = useRef<HTMLDialogElement>(null)
  const [paused, pause] = useState(() => localStorage.scenePaused === 'yes')
  const [busy, set] = useState(false),
    [show, toggle] = useState(false),
    [message, error] = useState('')
  return (
    <main className={'sign entry' + (paused ? ' paused' : '')}>
      <div className="loginLandscape" aria-hidden="true">
        <div className="sunGlow" />
        <div className="mist" />
        <svg
          className="flock"
          viewBox="0 0 145 60"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          {[
            [22, 36, 0.7],
            [71, 17, 1],
            [109, 32, 0.5],
            [132, 46, 0.36],
          ].map(([x, y, s]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
              <path d="M-17 -6 Q-7 -8 0 2 Q7 -9 18 -8" />
            </g>
          ))}
        </svg>
      </div>
      <div className="entryTop">
        <div className="brand">
          <img width="36" height="36" src="/icon.svg" alt="" /> Iseeyou
        </div>
        <button
          type="button"
          className="sceneControl"
          aria-label={paused ? 'Putar animasi' : 'Jeda animasi'}
          onClick={() => {
            localStorage.scenePaused = paused ? 'no' : 'yes'
            pause(!paused)
          }}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button type="button" aria-haspopup="dialog" onClick={() => help.current?.showModal()}>
          <BookOpen /> Panduan
        </button>
      </div>
      <section className="invitation">
        <p>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date())}</p>
        <h1>
          Apa yang ingin
          <br />
          kamu <em>ingat?</em>
        </h1>
      </section>
      <div className="card">
        <form
          className="pad stack"
          onSubmit={async (e) => {
            e.preventDefault()
            const password = new FormData(e.currentTarget).get('password') as string
            set(true)
            error('')
            try {
              const res = await session('POST', password)
              if (res.ok) {
                location.reload()
                return
              }
              error(
                res.status === 429
                  ? 'Terlalu banyak percobaan. Tunggu satu menit.'
                  : res.status === 401
                    ? 'Kata sandi tidak cocok.'
                    : 'Login belum tersedia.',
              )
            } catch {
              error('Periksa koneksi internet lalu coba lagi.')
            } finally {
              set(false)
            }
          }}
        >
          <div className="signIntro">
            <h2>Jurnal pribadi</h2>
            <p>Masuk untuk melanjutkan tulisanmu.</p>
          </div>
          <input type="text" autoComplete="username" value="Pemilik" hidden readOnly />
          <div className="credential">
            <label htmlFor="pass">Kata sandi</label>
            <div className="search">
              <LockKeyhole />
              <input
                id="pass"
                placeholder="Masukkan kata sandi"
                name="password"
                required
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={150}
              />
              <button
                type="button"
                aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>
          {message && <p role="alert">{message}</p>}
          <button disabled={busy} className="primary">
            {busy ? 'Memeriksa…' : 'Masuk'}
            <ArrowRight />
          </button>
        </form>
      </div>
      <dialog
        ref={help}
        className="entryHelp"
        aria-labelledby="guide-title"
        onClick={(e) => {
          if (e.target === help.current) help.current.close()
        }}
      >
        <div>
          <div className="entryTop">
            <h2 id="guide-title">Panduan jurnal</h2>
            <button aria-label="Tutup panduan" onClick={() => help.current?.close()}>
              <X />
            </button>
          </div>
          {guide.map(([question, answer], i) => (
            <details key={question} open={i === 0}>
              <summary>
                {question}
                <ChevronDown />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </dialog>
    </main>
  )
}
