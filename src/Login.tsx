import { useState } from 'react'
import { LockKeyhole, Eye, EyeOff, ArrowRight } from 'lucide-react'
import { session } from './cloud'
export function Login() {
  const [busy, set] = useState(false),
    [show, toggle] = useState(false),
    [message, error] = useState('')
  return (
    <main className="sign">
      <div className="loginLandscape" aria-hidden="true" />
      <div className="card">
        <div className="cover">
          <div className="brand">
            <img width="36" src="/icon.svg" alt="" /> Iseeyou
          </div>
        </div>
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
            <h1>Jurnal pribadi</h1>
            <p>Masuk untuk melanjutkan catatanmu.</p>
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
    </main>
  )
}
