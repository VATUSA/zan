import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { ApplicationStatus } from '../components/ApplicationStatus'
import { SignInPrompt } from '../components/SignInPrompt'
import { Tick } from '../components/Strip'
import { TextArea } from '../components/TextArea'
import { BUTTON, Empty, Notice, PRIMARY } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useMyApplication } from '../hooks/useMyApplication'
import { DISCORD_INVITE } from '../lib/links'
import { apiGet, apiSend } from '../utils/api'
import { canApplyToVisit } from '../utils/roles'

const MAX_REASON = 2000 // same limit as the API

// Shown before login, when there's nobody to check yet. The real rules live in the API, in
// utils/eligibility.js, so change these when those change.
const REQUIREMENTS = [
  ['Home facility', 'Any except ZAN'],
  ['Rating', 'S3 or above'],
  ['Since your last promotion', '90 days'],
  ['Controlled since then', '50 hours'],
]

// What to do about an item that isn't met, by the id the API gives it.
const HELP = {
  'home-facility': 'Join a facility on vatusa.net first.',
  rating: 'You are welcome to apply once you have your S3.',
  hours: 'Staff look this one up themselves.',
}

function ApplyToVisit() {
  const { user, loading } = useAuth()

  return (
    <div className="min-h-screen flex flex-col bg-navy text-ink font-mulish">
      <Navbar />
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 sm:px-10 pt-8 sm:pt-12 pb-20">
        {!user && loading && <Empty>Loading...</Empty>}
        {!user && !loading && (
          <>
            <div className="grid lg:grid-cols-[minmax(0,1fr)_460px] gap-x-16 gap-y-12 items-start">
              <SignInPrompt title="Apply to visit">
                Log in with VATSIM and we will check your record against the list, then you can send your application.
              </SignInPrompt>
              <Checklist title="What we check">
                {REQUIREMENTS.map(([label, answer]) => <Line key={label} label={label} answer={answer} />)}
              </Checklist>
            </div>
            <NeedToApply />
          </>
        )}
        {user && !canApplyToVisit(user) && <AlreadyHere />}
        {user && canApplyToVisit(user) && <Application user={user} />}
      </main>
      <Footer />
    </div>
  )
}

// From VATUSA2's letter, which is printed in full on the Home page.
function NeedToApply() {
  return (
    <section className="mt-12 rounded-[3px] bg-gold text-navy px-6 sm:px-10 py-7 sm:py-8 grid md:grid-cols-[minmax(0,.8fr)_minmax(0,1fr)] gap-x-12 gap-y-3 items-center">
      <h2 className="display text-[clamp(30px,3.6vw,46px)]">You may not need to apply</h2>
      <p className="max-w-[60ch] text-[16px] font-semibold leading-relaxed">
        VATUSA home controllers rated S3 or above can already control at Anchorage, as long as they are active and in
        good standing. Apply if you want a Tier 2 endorsement.
      </p>
    </section>
  )
}

function AlreadyHere() {
  return (
    <div>
      <h1 className="display max-w-[14ch] text-[clamp(52px,8vw,112px)]">You already control here</h1>
      <p className="mt-6 max-w-[52ch] text-[17px] text-muted leading-relaxed">
        You are on the Anchorage roster, so there is nothing to apply for. Your certifications are on your profile.
      </p>
      <Link to="/profile" className={`${PRIMARY} mt-8 !px-7 !py-3.5`}>Open my profile</Link>
    </div>
  )
}

function Application({ user }) {
  const [record, setRecord] = useState(null)
  const [failed, setFailed] = useState(false)
  const { application, reload } = useMyApplication(user.cid)
  const [justSent, setJustSent] = useState(false)
  const [applyingAgain, setApplyingAgain] = useState(false)

  const check = useCallback(
    () =>
      apiGet(`/api/apply/eligibility/${user.cid}`)
        .then((data) => { setRecord(data); setFailed(false) })
        .catch(() => setFailed(true)),
    [user.cid]
  )

  useEffect(() => {
    check()
  }, [check])

  const unmet = record?.checklist.filter((item) => item.passed === false) ?? []
  const isUnmet = (id) => unmet.some((item) => item.id === id)

  // The login can be older than their place on the roster, so the fresh check gets a say too.
  if (isUnmet('not-zan') || isUnmet('not-visiting')) return <AlreadyHere />

  if (application === undefined || (!record && !failed)) {
    return (
      <>
        <h1 className="display text-[clamp(60px,10vw,132px)]">Apply to visit</h1>
        <Empty>Checking your VATUSA record...</Empty>
      </>
    )
  }

  // `justSent` and the checklist cover an application whose status couldn't be fetched.
  if (justSent || application?.status === 'pending' || isUnmet('no-pending')) {
    return <Waiting justSent={justSent} application={application} />
  }
  if (application && !applyingAgain) {
    return <Decided application={application} onApplyAgain={() => setApplyingAgain(true)} />
  }

  return (
    <>
      <h1 className="display text-[clamp(60px,10vw,132px)]">Apply to visit</h1>
      {/* No use to someone who isn't an S3 on a home roster yet */}
      {!isUnmet('rating') && !isUnmet('home-facility') && <NeedToApply />}

      {failed && (
        <div className="mt-10">
          <Notice>We couldn't check your VATUSA record. Either VATUSA isn't answering, or it has no account for CID {user.cid}.</Notice>
          <button type="button" onClick={() => { setFailed(false); check() }} className={`${PRIMARY} mt-5`}>Check again</button>
        </div>
      )}
      {record && !failed && (
        <div className="mt-12 grid lg:grid-cols-[460px_minmax(0,1fr)] gap-x-16 gap-y-12 items-start">
          <Checklist
            tone={unmet.length ? 'gold' : 'teal'}
            title={unmet.length ? `${unmet.length} still to go` : 'Ready to apply'}
          >
            {record.checklist.map((item) => (
              <Line
                key={item.label}
                label={item.label}
                passed={item.passed}
                answer={item.passed === null ? 'Staff check' : item.passed ? 'Check' : 'Not yet'}
                help={item.passed ? null : item.detail ?? HELP[item.id]}
              />
            ))}
          </Checklist>

          {unmet.length > 0 ? <NotReady /> : <Form record={record} onSent={() => reload().then(() => setJustSent(true))} />}
        </div>
      )}
    </>
  )
}

// Set out like the checklists pilots use: the item, a row of dots, then the answer.
function Checklist({ title, tone, children }) {
  const band = tone === 'teal' ? 'bg-teal' : tone === 'gold' ? 'bg-gold' : 'bg-[#9DB8FF]'
  return (
    <section className="rounded-[3px] overflow-hidden bg-[#E9ECF4] text-navy">
      <h2 className={`display px-6 py-3 text-[27px] ${band}`}>{title}</h2>
      <ul className="px-6 pt-3 pb-5">{children}</ul>
    </section>
  )
}

function Line({ label, answer, passed, help }) {
  return (
    <li className="py-2.5">
      <div className="flex items-baseline gap-2.5 text-[15.5px]">
        <span className="max-w-[70%] font-semibold leading-snug">{label}</span>
        <span className="flex-1 min-w-4 border-b-2 border-dotted border-navy/35" aria-hidden="true" />
        <span className={`flex items-baseline gap-1.5 font-extrabold whitespace-nowrap ${passed === false ? 'text-[#B3261E]' : ''}`}>
          {passed && <span className="self-center"><Tick /></span>}
          {answer}
        </span>
      </div>
      {help && <p className="mt-1 max-w-[70%] text-[14px] text-navy/75 leading-snug">{help}</p>}
    </li>
  )
}

function NotReady() {
  return (
    <section>
      <h2 className="display text-[clamp(32px,4vw,48px)]">Not quite yet</h2>
      <p className="mt-4 max-w-[52ch] text-[16.5px] text-muted leading-relaxed">
        The application opens here once everything on the list is done. If something looks wrong, or you are not sure
        what to do next, ask us on Discord.
      </p>
      <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" className={`${BUTTON} mt-6 border border-white/30 hover:border-gold hover:text-gold`}>Join the Discord</a>
    </section>
  )
}

function Form({ record, onSent }) {
  const [reason, setReason] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)

  const send = async (e) => {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      // The API takes everything except the reason from VATUSA itself, so that's all it needs.
      await apiSend('POST', '/api/apply/submit', { reason })
      onSent()
    } catch (err) {
      setError(`Your application wasn't sent. ${err.message}.`)
      setSending(false)
    }
  }

  return (
    <form onSubmit={send}>
      <h2 className="display text-[clamp(32px,4vw,48px)]">Your application</h2>
      <dl className="mt-5 border-t border-white/20">
        {[['Name', `${record.fname} ${record.lname}`], ['Rating', record.rating], ['Home facility', record.facility], ['Email', record.email]].map(([label, value]) => (
          <div key={label} className="py-3 border-b border-white/10 flex items-baseline justify-between gap-6 text-[15.5px]">
            <dt className="text-muted2 whitespace-nowrap">{label}</dt>
            <dd className="font-bold text-right [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 mb-8 text-[14px] text-muted2">Taken from your VATUSA record.</p>

      <TextArea
        id="reason"
        label="Why would you like to visit? (optional)"
        hint="If you are after a Tier 2 endorsement, say so here."
        value={reason}
        onChange={setReason}
        max={MAX_REASON}
      />

      {error && <Notice>{error}</Notice>}
      <button type="submit" disabled={sending} className={`${PRIMARY} mt-6 !px-7 !py-3.5`}>
        {sending ? 'Sending...' : 'Send application'}
      </button>
    </form>
  )
}

const TITLE = 'display max-w-[16ch] text-[clamp(52px,8vw,112px)]'

function Waiting({ justSent, application }) {
  return (
    <div>
      <h1 className={TITLE} role={justSent ? 'status' : undefined}>{justSent ? 'Application sent' : 'Your application is in'}</h1>
      {application && <div className="mt-10 max-w-[900px]"><ApplicationStatus application={application} /></div>}
      <p className="mt-8 max-w-[56ch] text-[17px] text-muted leading-relaxed">
        It is with our staff now and there is nothing else you need to do. Come back to this page to see the decision.
        Any questions in the meantime, ask on Discord.
      </p>
      <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} mt-8 !px-7 !py-3.5`}>Join the Discord</a>
    </div>
  )
}

// Accepted people stop seeing this once they're on the VATUSA roster (see AlreadyHere). Applying
// again stays possible for both, because someone accepted a while ago may have left since.
function Decided({ application, onApplyAgain }) {
  const accepted = application.status === 'approved'
  return (
    <div>
      <h1 className={TITLE}>{accepted ? 'You have been accepted' : 'Not accepted this time'}</h1>
      <div className="mt-10 max-w-[900px]"><ApplicationStatus application={application} /></div>
      <p className="mt-8 max-w-[56ch] text-[17px] text-muted leading-relaxed">
        {accepted
          ? 'The last step is staff adding you to our visiting roster on VATUSA. If that has not happened after a few days, ask on Discord.'
          : 'If you would like to know why, ask our staff on Discord. You can apply again when you are ready.'}
      </p>
      <div className="mt-8 flex flex-wrap gap-2.5">
        <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} !px-7 !py-3.5`}>Join the Discord</a>
        <button type="button" onClick={onApplyAgain} className={`${BUTTON} !px-7 !py-3.5 border border-white/30 hover:border-gold hover:text-gold`}>Apply again</button>
      </div>
      {accepted && <p className="mt-5 text-[14px] text-muted2">Only apply again if you were on our roster and have left since.</p>}
    </div>
  )
}

export default ApplyToVisit
