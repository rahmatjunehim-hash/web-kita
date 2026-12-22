import { ChevronDown } from 'lucide-react'
import { useEffect, useRef } from 'react'

const questions = [
  ['Untuk apa jurnal ini?', 'Simpan catatan harian, rencanakan tindak lanjut, dan lihat kembali perkembanganmu lewat rekap.'],
  ['Bagaimana mencari catatan lama?', 'Buka Semua catatan untuk mencari kata atau pilih tanggal di Kalender.'],
  ['Bagaimana berpindah dari laptop ke HP?', 'Tunggu hingga status Tersimpan, lalu buka jurnal di perangkat lain dengan akun yang sama.'],
  ['Bagaimana mengubah lokasi cuaca?', 'Buka Pengaturan, pilih Edit profil, lalu isi kota. Kamu juga bisa memilih Gunakan lokasi pada menu cuaca.'],
]

export function JournalFooter() {
  const first = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const item = first.current
    if (!item || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        item.open = true
        observer.disconnect()
      }
    }, { threshold: 0.35 })
    observer.observe(item)
    return () => observer.disconnect()
  }, [])
  return (
    <footer className="journalFooter">
      <section className="faqSection" aria-labelledby="faq-title">
        <div>
          <p className="faqKicker">PANDUAN SINGKAT</p>
          <h2 id="faq-title">Apa yang ingin kamu tanyakan?</h2>
          <p>Hal yang mungkin ingin kamu ketahui sebelum membuka jurnal.</p>
        </div>
        <div className="faqList">
          {questions.map(([question, answer], i) => (
            <details key={question} ref={i === 0 ? first : undefined} name="journal-faq">
              <summary>{question}<ChevronDown aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <div className="footerLine">
        <span>© {new Date().getFullYear()} Journal Yossika</span>
        <span>Jurnal pribadi</span>
      </div>
    </footer>
  )
}
