import { SceneControls, useWeather } from './Weather'
import { Lake } from './Lake'
import { useToday } from './localTime'
import { useRef, useState } from 'react'
import { LockKeyhole, Eye, EyeOff, ArrowRight, BookOpen, X, ChevronDown } from 'lucide-react'
import { session } from './cloud'
import { Avatar } from './Profile'
import type { Profile } from './core'
import { JournalLoading } from './JournalLoading'
import { JournalFooter } from './JournalFooter'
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
export function Login({
  onSignedIn,
  profile,
  openProfile,
  openJournal,
}: {
  onSignedIn?: () => Promise<void>
  profile?: Profile
  openProfile?: () => void
  openJournal?: () => void
}) {
  const today = useToday()
  const help = useRef<HTMLDialogElement>(null)
  useWeather(undefined, !profile)
  const [busy, set] = useState(false),
    [show, toggle] = useState(false),
    [message, error] = useState('')
  return (
    <>
    <main className="sign entry">
      <Lake full />
      <div className="entryTop">
        <a className="brand journalBrand" href="/" aria-label="Beranda jurnal">
          <img width="36" height="36" src="/icon.svg" alt="" /> Journal
        </a>
        <SceneControls />
        <button type="button" aria-haspopup="dialog" onClick={() => help.current?.showModal()}>
          <BookOpen /> Panduan
        </button>
      </div>
      <section className="invitation">
        <p>
          {new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(
            new Date(today + 'T12:00:00'),
          )}
        </p>
        <h1>
          Apa yang ingin
          <br />
          kamu <em>ingat?</em>
        </h1>
      </section>
      {profile && openProfile ? (
        <div className="card pad stack welcomeProfile">
          <Avatar name={profile.name || 'Pemilik'} photo={profile.photo} />
          <div className="signIntro">
            <h2>Halo, {profile.name || 'Pemilik'}</h2>
            <p>{profile.bio || 'Profil jurnal pribadimu sudah siap.'}</p>
            {profile.city && <p>{profile.city}</p>}
          </div>
          <button className="primary" onClick={openProfile}>
            Buka profil <ArrowRight />
          </button>
          {openJournal && <button className="soft" onClick={openJournal}>Buka jurnal</button>}
        </div>
      ) : <div className="card">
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
                if (onSignedIn) await onSignedIn()
                else location.reload()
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
      </div>}
      {busy && <JournalLoading />}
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
    <JournalFooter />
    </>
  )
}
