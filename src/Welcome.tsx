import { ArrowRight, BookOpen } from 'lucide-react'
import { Lake } from './Lake'
import { SceneControls } from './Weather'
import { Avatar } from './Profile'
import { useToday } from './localTime'
import type { Profile } from './core'
import { JournalFooter } from './JournalFooter'

export function Welcome({ profile, openJournal }: {
  profile: Profile
  openJournal: () => void
}) {
  const today = useToday()
  return (
    <>
      <main className="sign entry">
        <Lake full />
        <div className="entryTop">
          <a className="brand journalBrand" href="/" onClick={(e) => { e.preventDefault(); openJournal() }}>
            <img width="36" height="36" src="/icon.svg" alt="" /> Iseeyou
          </a>
          <SceneControls />
          <a className="entryGuideLink" href="#faq-title" onClick={(e) => {
            e.preventDefault()
            document.getElementById('faq-title')?.scrollIntoView({
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
              block: 'start',
            })
          }}><BookOpen /> Panduan</a>
        </div>
        <section className="invitation">
          <p>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date(today + 'T12:00:00'))}</p>
          <h1>Apa yang ingin<br />kamu <em>ingat?</em></h1>
        </section>
        <div className="card pad stack welcomeProfileCard">
          <button className="welcomeIdentity" onClick={openJournal} aria-label={'Buka jurnal ' + profile.name}>
            <Avatar name={profile.name} photo={profile.photo} />
            <span><strong>Halo, {profile.name}</strong><small>Jurnal pribadi · Sesi aktif</small></span>
          </button>
          <p>{profile.bio || 'Jurnalmu siap dilanjutkan.'}</p>
          <button className="primary" onClick={openJournal}>Masuk jurnal <ArrowRight /></button>
        </div>
      </main>
      <JournalFooter />
    </>
  )
}
