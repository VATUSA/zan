import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { BUTTON, Empty, Notice } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useOnline } from '../hooks/useOnline'
import { useRoster } from '../hooks/useRoster'
import { DISCORD_INVITE } from '../lib/links'
import { hasMinimumRole, roleName } from '../utils/roles'
import { toneForRole } from '../utils/tones'

// What each position does, in terms of what you'd ask them about. Edit freely.
const ABOUT = {
  ATM: 'Runs the facility and has the final say on how it works. Go here with anything that needs a decision, or a problem you want handled privately.',
  DATM: 'Runs Anchorage alongside the ATM and stands in when they are away.',
  TA: 'Runs the training program. Ask about starting training, your next rating or finding an instructor.',
  WM: 'Builds and looks after this website. Report anything here that is broken.',
  EC: 'Plans events and staffs them. Pitch an idea or ask for ATC at yours.',
  FE: 'Keeps the procedures, letters of agreement and radar files up to date.',
}

function Staff() {
  const { user } = useAuth()
  const { roster, loading, error } = useRoster()
  const { controllers } = useOnline()
  // Member pages open from Instructor up. Everyone else gets plain names, not a dead end.
  const canOpen = hasMinimumRole(user?.zanRole, 'INS')

  const holders = (role) =>
    roster
      .filter((m) => m.roles.includes(role))
      .map((m) => ({ ...m, online: controllers?.find((c) => c.cid === m.cid) }))

  const vacant = Object.keys(ABOUT).filter((role) => holders(role).length === 0)
  const ready = !loading && !error

  return (
    <div className="min-h-screen flex flex-col bg-navy text-ink font-mulish">
      <Navbar />

      <main className="flex-1">
        <header className="max-w-[1320px] mx-auto px-6 sm:px-10 pt-8 sm:pt-12 pb-10 sm:pb-14 flex flex-col md:flex-row md:items-end justify-between gap-5 md:gap-12">
          <h1 className="display text-[clamp(60px,10vw,132px)]">Staff</h1>
          <p className="max-w-[42ch] text-[17px] text-muted leading-relaxed md:pb-2">
            Volunteers who run Anchorage in their spare time. Find the person who looks after what you need.
          </p>
        </header>

        {loading && <div className="max-w-[1320px] mx-auto px-6 sm:px-10"><Empty>Loading staff...</Empty></div>}
        {error && <div className="max-w-[1320px] mx-auto px-6 sm:px-10 pb-16"><Notice>{error}</Notice></div>}

        {ready && (
          <>
            <section className="bg-gold text-navy">
              <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-10 sm:py-14 grid lg:grid-cols-[minmax(0,1fr)_360px] gap-x-16 gap-y-6 items-end">
                <div>
                  <h2 className="font-extrabold text-[18px]">{roleName('ATM')}</h2>
                  <Names people={holders('ATM')} canOpen={canOpen} dark size="text-[clamp(56px,10.5vw,148px)]" />
                </div>
                <p className="max-w-[46ch] text-[16.5px] font-semibold leading-relaxed lg:pb-3">{ABOUT.ATM}</p>
              </div>
            </section>

            <section className="bg-[#0D1838]">
              <div className="max-w-[1320px] mx-auto px-6 sm:px-10 grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/15">
                {['DATM', 'TA'].map((role) => (
                  <Position key={role} role={role} people={holders(role)} canOpen={canOpen} size="text-[clamp(44px,5.6vw,80px)]" className="py-10 sm:py-14 md:first:pr-12 md:last:pl-12" />
                ))}
              </div>
            </section>

            <section className="max-w-[1320px] mx-auto px-6 sm:px-10 grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/15">
              {['WM', 'EC', 'FE'].map((role) => (
                <Position key={role} role={role} people={holders(role)} canOpen={canOpen} size="text-[clamp(38px,3.6vw,52px)]" className="py-10 sm:py-14 md:px-8 md:first:pl-0 md:last:pr-0" />
              ))}
            </section>

            <section className="border-t border-white/15">
              <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-12 sm:py-16 grid lg:grid-cols-[300px_minmax(0,1fr)] gap-x-16 gap-y-10">
                <div>
                  <h2 className="display text-[clamp(34px,4vw,48px)] text-teal">Training team</h2>
                  <p className="mt-4 max-w-[38ch] text-[16px] text-muted leading-relaxed">
                    The people you will meet in training sessions, from your first ground position to center.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-10">
                  {['INS', 'MTR'].map((role) => (
                    <div key={role}>
                      <h3 className="font-extrabold text-[17px] pb-3 border-b-[3px] border-teal">{roleName(role)}s</h3>
                      {holders(role).length === 0 && <p className="py-4 text-[15px] text-muted2">None at the moment.</p>}
                      <ul>
                        {holders(role).map((m) => (
                          <li key={m.cid} className="py-3 border-b border-white/10 flex items-baseline justify-between gap-4">
                            <span className="min-w-0">
                              <Name person={m} canOpen={canOpen} className="font-bold text-[17px]" />
                              <OnNow online={m.online} />
                            </span>
                            <span className="display text-[21px] text-muted">{m.rating}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="border-t border-white/15">
              <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <p className="max-w-[60ch] text-[17px] leading-relaxed">
                  {vacant.length > 0
                    ? <><strong className="font-extrabold">Open right now: {vacant.map(roleName).join(', ')}.</strong> If you would like to help, say hello on Discord.</>
                    : 'The quickest way to reach any of us is on Discord.'}
                </p>
                <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" className={`${BUTTON} self-start !px-7 !py-3.5 bg-gold hover:bg-goldLight text-navy whitespace-nowrap`}>Join the Discord</a>
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}

function Position({ role, people, canOpen, size, className }) {
  return (
    <div className={className}>
      <h2 className={`font-extrabold text-[17px] ${toneForRole(role).text}`}>{roleName(role)}</h2>
      <Names people={people} canOpen={canOpen} size={size} />
      <p className="mt-5 max-w-[44ch] text-[15.5px] text-muted leading-relaxed">{ABOUT[role]}</p>
    </div>
  )
}

function Names({ people, canOpen, size, dark }) {
  if (people.length === 0) {
    return <p className={`display mt-3 ${size} ${dark ? 'text-navy/50' : 'text-white/30'}`}>Vacant</p>
  }
  return people.map((m) => (
    <div key={m.cid} className="mt-3">
      <Name person={m} canOpen={canOpen} className={`block display break-words ${size}`} />
      <OnNow online={m.online} dark={dark} />
    </div>
  ))
}

function Name({ person: m, canOpen, className }) {
  const name = `${m.fname} ${m.lname}`
  if (!canOpen) return <span className={className}>{name}</span>
  return <Link to={`/roster/member/${m.cid}`} className={`${className} hover:underline decoration-[3px] underline-offset-[6px]`}>{name}</Link>
}

function OnNow({ online, dark }) {
  if (!online) return null
  return (
    <span className="mt-2 flex items-center gap-2 text-[14.5px] font-bold">
      <span className={`w-2.5 h-2.5 ${dark ? 'bg-navy' : 'bg-teal'}`} aria-hidden="true" />
      On {online.callsign} now
    </span>
  )
}

export default Staff
