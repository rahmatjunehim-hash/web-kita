import { useRef, useState } from 'react'
import { Camera, Check } from 'lucide-react'
import { iso, type Profile } from './core'

export function Avatar({ name, photo }: { name: string; photo?: string }) {
  return photo ? (
    <img className="avatar" alt="" src={photo} />
  ) : (
    <b className="avatar">{Array.from(name.trim())[0]?.toUpperCase()}</b>
  )
}

export function ProfileForm({
  profile,
  name,
  save,
  close,
}: {
  profile?: Profile
  name: string
  save: (p: Profile) => void
  close: () => void
}) {
  const [form, set] = useState<Profile>(
    profile ?? { name, photo: '', bio: '', city: '', birthday: '' },
  )
  const [error, warn] = useState(''),
    [busy, working] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const change = (patch: Partial<Profile>) => set((old) => ({ ...old, ...patch }))
  async function photo(f?: File) {
    if (!f) return
    warn('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 12 * 1024 * 1024) {
      warn('Pilih JPG, PNG atau WebP hingga 12 MB.')
      return
    }
    working(true)
    try {
      const bitmap = await createImageBitmap(f)
      try {
        const c = document.createElement('canvas')
        c.width = c.height = 256
        const ctx = c.getContext('2d')!
        ctx.fillStyle = '#edf6f2'
        ctx.fillRect(0, 0, 256, 256)
        const side = Math.min(bitmap.width, bitmap.height)
        ctx.drawImage(
          bitmap,
          (bitmap.width - side) / 2,
          (bitmap.height - side) / 2,
          side,
          side,
          0,
          0,
          256,
          256,
        )
        const url = c.toDataURL('image/jpeg', 0.8)
        if (url.length > 100000) throw Error()
        change({ photo: url })
      } finally {
        bitmap.close()
      }
    } catch {
      warn('Foto tidak bisa dibaca. Coba gambar lain.')
    } finally {
      working(false)
    }
  }
  return (
    <form
      className="profileForm"
      onSubmit={(e) => {
        e.preventDefault()
        if (form.name.trim() && !busy)
          save({ ...form, name: form.name.trim(), city: form.city.trim(), bio: form.bio.trim() })
      }}
    >
      <div className="photoPick">
        <Avatar name={form.name || name} photo={form.photo} />
        <input
          hidden
          type="file"
          ref={picker}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            void photo(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <div>
          <button
            type="button"
            disabled={busy}
            className="soft"
            onClick={() => picker.current?.click()}
          >
            <Camera />
            {busy ? 'Memproses…' : form.photo ? 'Ganti foto' : 'Pilih foto'}
          </button>
          {form.photo && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                change({ photo: '' })
                warn('')
              }}
            >
              Hapus foto
            </button>
          )}
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <label>
        Nama tampilan
        <input
          required
          autoComplete="name"
          value={form.name}
          maxLength={50}
          onChange={(e) => change({ name: e.target.value })}
        />
      </label>
      <label>
        Tentang saya
        <textarea
          placeholder="Tulis sedikit tentang dirimu"
          rows={3}
          maxLength={240}
          value={form.bio}
          onChange={(e) => change({ bio: e.target.value })}
        />
      </label>
      <label>
        Tanggal lahir <small>Opsional</small>
        <input
          type="date"
          max={iso()}
          value={form.birthday}
          onChange={(e) => change({ birthday: e.target.value })}
        />
      </label>
      <label>
        Kota <small>Opsional</small>
        <input
          autoComplete="address-level2"
          placeholder="Kota tempat tinggal"
          maxLength={80}
          value={form.city}
          onChange={(e) => change({ city: e.target.value })}
        />
      </label>
      <small>Profil tersimpan bersama jurnal pribadi dan ikut dalam cadangan JSON.</small>
      <div className="flex">
        <button type="button" onClick={close}>
          Batal
        </button>
        <button className="primary grow" disabled={busy || !form.name.trim()}>
          <Check />
          Simpan profil
        </button>
      </div>
    </form>
  )
}

const art = [
  <>
    <rect x="5" y="3" width="14" height="18" rx="3" className="wash" />
    <path d="M9 3v18M3 8h3M3 16h3M12 8h4m-4 4h3" />
  </>,
  <>
    <rect x="3" y="5" width="18" height="16" rx="4" className="wash" />
    <path d="M3 10h18M8 3v4m8-4v4" />
    <path d="M8 15l3 3 5-5" className="accentLine" />
  </>,
  <>
    <path d="M3 9V6a2 2 0 012-2h5l3 3h6a2 2 0 012 2v2" />
    <path
      className="wash"
      d="M4 10h16q2 0 1.7 2l-1.1 6q-.3 2-2.4 2H5.8q-2.1 0-2.4-2l-1.1-6Q2 10 4 10Z"
    />
    <path d="M10 14h4" />
  </>,
  <>
    <rect x="4" y="4" width="16" height="17" rx="4" className="wash" />
    <path d="M9 3h6v4H9zM8 14l3 3 5-6" className="accentLine" />
  </>,
  <>
    <rect x="3" y="12" width="4" height="9" rx="2" className="wash" />
    <rect x="10" y="3" width="4" height="18" rx="2" className="wash" />
    <rect x="17" y="8" width="4" height="13" rx="2" className="wash" />
  </>,
  <>
    <path className="wash" d="m9.4 3-.7 2.1-2 .9-2-.9L2.8 8.4l1.7 1.5v2.3l-1.7 1.5L4.7 17l2-.9 2 .9.7 2.2h4.1l.7-2.2 2-.9 2 .9 1.9-3.3-1.7-1.5V9.9l1.7-1.5-1.9-3.3-2 .9-2-.9L13.5 3z" />
    <circle cx="11.5" cy="11" r="3.2" className="accentLine" />
  </>,
]
export function DockIcon({ index }: { index: number }) {
  return (
    <span className={'dockArt art' + index} aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {art[index]}
      </svg>
    </span>
  )
}
