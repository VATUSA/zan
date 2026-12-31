import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { ApplicationStatus } from '../components/ApplicationStatus'
import { BigStrip } from '../components/BigStrip'
import { CertificationTile } from '../components/CertificationTile'
import { FeedbackEntry } from '../components/FeedbackEntry'
import { SignInPrompt } from '../components/SignInPrompt'
import { BUTTON, Empty, Notice, PRIMARY, Section } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useMyApplication } from '../hooks/useMyApplication'
import { useOnline } from '../hooks/useOnline'
import { useRoster } from '../hooks/useRoster'
import { DISCORD_INVITE } from '../lib/links'
import { apiGet } from '../utils/api'
import { CERTIFICATIONS } from '../utils/certifications'
import { canApplyToVisit, roleName } from '../utils/roles'

function Profile() {
  const { user, loading } = useAuth()

  return (
    <div className="min-h-screen flex flex-col bg-navy text-ink font-mulish">
      <Navbar />
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 sm:px-10 pt-4 sm:pt-6 pb-20">
        {user && <SignedIn user={user} />}
        {!user && loading && <Empty>Loading your profile...</Empty>}
        {!user && !loading && (
          <div className="pt-4 sm:pt-6">
            <SignInPrompt title="Your profile">
              Log in with VATSIM to see your certifications, your feedback and how to get your Discord roles.
            </SignInPrompt>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}

function SignedIn({ user }) {
  const { roster, loading, error } = useRoster()
  const { controllers } = useOnline()
  const { feedback, failed } = useFeedbackAboutMe(user.cid)
  const { application } = useMyApplication(user.cid)
  const member = roster.find((m) => m.cid === user.cid)

  // Someone with no link to ZAN yet. Wait for the roster before deciding, because a login from
  // before they joined still says they aren't a member.
  const isGuest = !loading && !error && !member && !user.zanRole && canApplyToVisit(user)
  // Keep the initials box in place while the roster loads if we expect to fill it.
  const initials = member?.initials ?? (loading && !canApplyToVisit(user) ? '' : null)

  let facts = [member?.membership === 'home' ? 'Home controller' : 'Visiting controller', ...(member?.roles ?? []).map(roleName)]
  if (!member) {
    facts = [user.zanRole ? roleName(user.zanRole) : isGuest ? 'Not on the ZAN roster' : 'ZAN member']
  }

  return (
    <>
      <BigStrip
        name={member ? `${member.fname} ${member.lname}` : user.name}
        cid={user.cid}
        initials={initials}
        rating={member?.rating ?? user.rating}
        role={member?.role ?? user.zanRole}
        facts={facts}
        inactive={member?.status === 'inactive'}
        online={controllers?.find((c) => c.cid === user.cid)}
      />

      {isGuest && application && (
        <section className="mt-12 sm:mt-16">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2 className="display text-[clamp(30px,3.6vw,42px)]">Your visiting application</h2>
            <Link to="/apply" className="font-bold text-[14.5px] underline underline-offset-[6px] decoration-white/30 hover:decoration-gold">Open it</Link>
          </div>
          <ApplicationStatus application={application} />
        </section>
      )}

      {isGuest && application === null && (
        <section className="mt-[5px] rounded-[3px] bg-gold text-navy px-9 sm:px-14 py-8 sm:py-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h2 className="display text-[clamp(34px,4.6vw,60px)]">Come and control Alaska</h2>
            <p className="mt-3 max-w-[52ch] text-[16.5px] font-semibold leading-relaxed">
              VATUSA home controllers rated S3 or above can already control here. Apply to visit if you want a Tier 2
              endorsement.
            </p>
          </div>
          <Link to="/apply" className={`${BUTTON} self-start md:self-auto !px-7 !py-3.5 bg-navy text-ink hover:bg-[#13224D] whitespace-nowrap`}>Apply to visit</Link>
        </section>
      )}

      {isGuest && !failed && !feedback?.length ? (
        // Nothing of theirs to show yet, so the two useful sections share the width
        <div className="mt-12 sm:mt-16 grid gap-x-16 gap-y-14 md:grid-cols-2">
          <Discord />
          <Details user={user} />
        </div>
      ) : (
        <div className="mt-12 sm:mt-16 grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-14">
            {!isGuest && <Certifications member={member} loading={loading} error={error} />}
            <FeedbackAboutYou feedback={feedback} failed={failed} />
          </div>
          <aside className="space-y-14">
            <Discord />
            <Details user={user} />
          </aside>
        </div>
      )}
    </>
  )
}

function Certifications({ member, loading, error }) {
  return (
    <Section title="Certifications">
      {loading && <Empty>Loading your certifications...</Empty>}
      {error && <Notice>{error}</Notice>}
      {!loading && !error && !member && <Empty>You aren't on the ZAN roster on VATUSA, so there are no certifications to show.</Empty>}
      {member && (
        <>
          <ul className="mt-6 grid sm:grid-cols-3 gap-[5px]">
            {CERTIFICATIONS.map((position) => (
              <CertificationTile key={position} position={position} held={member.endorsements.includes(position)} />
            ))}
          </ul>
          <p className="mt-4 text-[14.5px] text-muted2">Instructors sign these off as you train.</p>
        </>
      )}
    </Section>
  )
}

function useFeedbackAboutMe(cid) {
  const [feedback, setFeedback] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiGet('/api/feedback/about-me')
      .then((data) => { if (!cancelled) setFeedback(data) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [cid])

  return { feedback, failed }
}

function FeedbackAboutYou({ feedback, failed }) {
  return (
    <Section title="Feedback about you">
      {failed && <Notice>Your feedback didn't load. Refresh the page to try again.</Notice>}
      {feedback?.length === 0 && <Empty>Nothing yet. When a pilot leaves feedback about your controlling, it shows here once staff publish it.</Empty>}
      <ul>
        {feedback?.map((f) => <FeedbackEntry key={f.id} feedback={f} />)}
      </ul>
    </Section>
  )
}

// Discord roles are handled by the VATUSA bot (configured for ZAN in VATUSA/discord-bot-v3-config).
// Members link Discord on their VATUSA profile and the bot applies their ZAN roles, so this only
// has to send them to the right places in the right order.
function Discord() {
  const steps = [
    'Join the ZAN Discord.',
    'Link your Discord account on your VATUSA profile.',
    <>Press the blue <strong className="font-extrabold text-ink">Sync</strong> button there to get your roles.</>,
  ]
  return (
    <Section title="Discord roles">
      <ol className="mt-5 space-y-3 text-[15.5px] text-muted leading-relaxed">
        {steps.map((step, i) => (
          <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)]">
            <span className="display text-[24px] text-gold" aria-hidden="true">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-col sm:flex-row lg:flex-col gap-2.5">
        <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" className={PRIMARY}>Join the Discord</a>
        <a href="https://www.vatusa.net/my/profile" target="_blank" rel="noopener noreferrer" className={`${BUTTON} border border-white/30 hover:border-gold hover:text-gold`}>Open my VATUSA profile</a>
      </div>
    </Section>
  )
}

function Details({ user }) {
  const rows = [['Email', user.email], ['Division', user.division], ['Home facility', user.facility]].filter(([, value]) => value)
  return (
    <Section title="Your details">
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="py-3.5 border-b border-white/10 flex items-baseline justify-between gap-6 text-[15.5px]">
            <dt className="text-muted2 whitespace-nowrap">{label}</dt>
            <dd className="font-bold text-right [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[14px] text-muted2 leading-relaxed">These come from VATSIM and VATUSA, and update each time you log in.</p>
    </Section>
  )
}

export default Profile
