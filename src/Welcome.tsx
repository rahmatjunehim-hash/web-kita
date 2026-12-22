import { ArrowRight, PencilLine } from 'lucide-react'
import { Lake } from './Lake'
import { Avatar } from './Profile'
import type { Profile } from './core'
import { JournalFooter } from './JournalFooter'

export function Welcome({ profile, openJournal, openProfile }: {
  profile: Profile
  openJournal: () => void
  openProfile: () => void
}) {
  return (
    <>
    <main className="welcomeScreen">
      <Lake full />
      <div className="welcomePanel">
        <div className="welcomeMark"><img src="/icon.svg" alt="" width="38" height="38" /> Iseeyou</div>
        <Avatar name={profile.name} photo={profile.photo} />
        <p className="welcomeEyebrow">Jurnal pribadi · Sesi aktif</p>
        <h1>Halo, {profile.name}</h1>
        <p>{profile.bio || 'Jurnalmu siap dilanjutkan.'}</p>
        <div className="welcomeActions">
          <button className="primary" onClick={openJournal}>Buka jurnal <ArrowRight /></button>
          <button className="soft" onClick={openProfile}><PencilLine /> Edit profil</button>
        </div>
      </div>
    </main>
    <JournalFooter />
    </>
  )
}
