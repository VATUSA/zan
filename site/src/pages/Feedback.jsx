import { useCallback, useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { SignInPrompt } from '../components/SignInPrompt'
import { TextArea } from '../components/TextArea'
import { BUTTON, Empty, FIELD, Notice, PRIMARY, Section, Segments } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useOnline } from '../hooks/useOnline'
import { useRoster } from '../hooks/useRoster'
import { apiGet, apiSend } from '../utils/api'
import { formatDate } from '../utils/dates'

const MAX_COMMENTS = 2000 // same limit as the API
const UNKNOWN = 'unknown'
const SENT_SHOWN = 4

// Class names are written out in full so Tailwind can see them.
const RATINGS = [
  { value: 'Excellent', picked: 'peer-checked:bg-teal' },
  { value: 'Good', picked: 'peer-checked:bg-[#9DB8FF]' },
  { value: 'Fair', picked: 'peer-checked:bg-gold' },
  { value: 'Poor', picked: 'peer-checked:bg-red-400' },
]

const fullName = (m) => `${m.fname} ${m.lname}`

function Feedback() {
  const { user, loading } = useAuth()

  return (
    <div className="min-h-screen flex flex-col bg-navy text-ink font-mulish">
      <Navbar />
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 sm:px-10 pt-8 sm:pt-12 pb-20">
        {!user && loading && <Empty>Loading...</Empty>}
        {!user && !loading && (
          <SignInPrompt title="Feedback">
            Flown with us lately? Tell us how it went. Log in with VATSIM first, so staff can follow up if they need to.
          </SignInPrompt>
        )}
        {user && <SignedIn user={user} />}
      </main>
      <Footer />
    </div>
  )
}

function SignedIn({ user }) {
  const { roster, error: rosterError } = useRoster()
  const { controllers } = useOnline()
  const [sent, setSent] = useState(null)
  const [sentFailed, setSentFailed] = useState(false)
  const [justSent, setJustSent] = useState(false)

  const loadSent = useCallback(
    () =>
      apiGet('/api/feedback/mine')
        .then((data) => { setSent(data); setSentFailed(false) })
        .catch(() => setSentFailed(true)),
    []
  )

  useEffect(() => {
    loadSent()
  }, [loadSent])

  // Whoever is on frequency and lets VATSIM show their name, apart from the person writing.
  const online = (controllers ?? []).filter((c) => c.cid && c.cid !== user.cid)

  // VATUSA controllers can work here without being on our roster, so anyone online is added too.
  const people = new Map(roster.filter((m) => m.cid !== user.cid).map((m) => [m.cid, fullName(m)]))
  online.forEach((c) => { if (!people.has(c.cid)) people.set(c.cid, c.name) })

  return (
    <>
      <h1 className="display text-[clamp(60px,10vw,132px)]">Feedback</h1>
      <div className="mt-10 sm:mt-12 grid lg:grid-cols-[minmax(0,1fr)_360px] gap-x-16 gap-y-16 items-start">
        {justSent
          ? <Thanks onAgain={() => setJustSent(false)} />
          : <Form people={people} online={online} rosterError={rosterError} onSent={() => { setJustSent(true); loadSent() }} />}
        <aside className="space-y-14">
          <Section title="Who reads it">
            <p className="mt-5 text-[15.5px] text-muted leading-relaxed">
              Staff read everything first, and they can see it came from you. If they share it with the controller, the
              controller sees your rating and what you wrote, but not your name.
            </p>
          </Section>
          <Sent feedback={sent} failed={sentFailed} people={people} />
        </aside>
      </div>
    </>
  )
}

function Form({ people, online, rosterError, onSent }) {
  const [about, setAbout] = useState('controller')
  const [cid, setCid] = useState('')
  const [position, setPosition] = useState('')
  const [rating, setRating] = useState(null)
  const [comments, setComments] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)

  const aboutController = about === 'controller'
  const options = [...people].sort((a, b) => a[1].localeCompare(b[1]))

  const send = async (e) => {
    e.preventDefault()
    if (aboutController && !cid) return setError('Choose a controller. If you are not sure who it was, pick the first option in the list.')
    if (!rating) return setError('Choose how it went, from Excellent to Poor.')

    setSending(true)
    setError(null)
    try {
      await apiSend('POST', '/api/feedback', {
        controllerCid: aboutController && cid !== UNKNOWN ? Number(cid) : null,
        position: aboutController ? position : '',
        rating,
        comments: comments.trim(),
      })
      onSent()
    } catch (err) {
      setError(`Your feedback wasn't sent. ${err.message}.`)
      setSending(false)
    }
  }

  // Any change clears the last error, so it never hangs around once it's been dealt with
  return (
    <form onSubmit={send} onChange={() => setError(null)} noValidate className="space-y-10">
      <div>
        <h2 className="mb-3 font-extrabold text-[17px]">What is it about?</h2>
        <Segments
          label="What is it about?"
          value={about}
          onChange={setAbout}
          options={[{ value: 'controller', label: 'A controller' }, { value: 'general', label: 'Anchorage in general' }]}
        />
      </div>

      {aboutController && (
        <div>
          {online.length > 0 && (
            <div className="mb-6">
              <p className="mb-3 text-[15px] text-muted">On frequency now. Pick one to fill in the boxes below.</p>
              <ul className="flex flex-wrap gap-2.5">
                {online.map((c) => {
                  const picked = cid === String(c.cid) && position === c.callsign
                  return (
                    <li key={c.callsign}>
                      <button
                        type="button"
                        aria-pressed={picked}
                        onClick={() => { setCid(String(c.cid)); setPosition(c.callsign); setError(null) }}
                        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-[3px] border text-[14.5px] ${picked ? 'bg-ink text-navy border-ink' : 'border-white/25 hover:border-gold'}`}
                      >
                        <span className="w-2 h-2 bg-teal outline outline-1 outline-navy/40" aria-hidden="true" />
                        <span className="font-bold">{people.get(c.cid) ?? c.name}</span>
                        <span className="font-mono text-[13px]">{c.callsign}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div className="grid sm:grid-cols-[minmax(0,1fr)_220px] gap-x-5 gap-y-6">
            <div>
              <label htmlFor="controller" className="font-extrabold text-[17px]">Controller</label>
              <select id="controller" value={cid} onChange={(e) => setCid(e.target.value)} className={`${FIELD} mt-3 block w-full [&>option]:bg-navy`}>
                <option value="" disabled>Choose a controller</option>
                <option value={UNKNOWN}>Not listed, or not sure who</option>
                {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="position" className="font-extrabold text-[17px]">Position</label>
              <input
                id="position"
                value={position}
                // The API only takes letters, numbers, dashes and underscores
                onChange={(e) => setPosition(e.target.value.toUpperCase().replace(/\s/g, '_').replace(/[^A-Z0-9_-]/g, ''))}
                maxLength={16}
                placeholder="ANC_APP"
                autoComplete="off"
                className={`${FIELD} mt-3 block w-full font-mono placeholder:text-muted3`}
              />
            </div>
          </div>
          {rosterError && <Notice>The list of controllers didn't load. Pick "Not listed" and tell us who it was below.</Notice>}
        </div>
      )}

      <fieldset>
        <legend className="font-extrabold text-[17px]">How did it go?</legend>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-[5px]">
          {RATINGS.map((r) => (
            <label key={r.value} className="cursor-pointer">
              <input type="radio" name="rating" value={r.value} checked={rating === r.value} onChange={() => setRating(r.value)} className="peer sr-only" />
              <span className={`grid place-items-center h-[84px] rounded-[2px] bg-[#0D1838] hover:bg-[#16234C] peer-checked:text-navy peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold display text-[30px] ${r.picked}`}>
                {r.value}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <TextArea
        id="comments"
        label="What happened? (optional)"
        hint={aboutController ? 'What they did well, or what could have gone better.' : 'An event, the website, the procedures, anything.'}
        value={comments}
        onChange={setComments}
        max={MAX_COMMENTS}
      />

      <div>
        {error && <div className="-mt-5 mb-5"><Notice>{error}</Notice></div>}
        <button type="submit" disabled={sending} className={`${PRIMARY} !px-7 !py-3.5`}>{sending ? 'Sending...' : 'Send feedback'}</button>
      </div>
    </form>
  )
}

function Thanks({ onAgain }) {
  return (
    <section role="status" className="rounded-[3px] bg-teal text-navy px-6 sm:px-10 py-9 sm:py-12">
      <h2 className="display text-[clamp(44px,6vw,80px)]">Feedback sent</h2>
      <p className="mt-4 max-w-[48ch] text-[16.5px] font-semibold leading-relaxed">Thank you. Staff will read it before anyone else does.</p>
      <button type="button" onClick={onAgain} className={`${BUTTON} mt-7 bg-navy text-ink hover:bg-[#13224D]`}>Leave more feedback</button>
    </section>
  )
}

function Sent({ feedback, failed, people }) {
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? feedback : feedback?.slice(0, SENT_SHOWN)

  const about = (f) => {
    if (f.controller_cid) return people.get(f.controller_cid) ?? `Controller ${f.controller_cid}`
    return f.position ? 'Controller not named' : 'General'
  }

  return (
    <Section title="What you've sent">
      {failed && <Notice>Your earlier feedback didn't load. Refresh the page to try again.</Notice>}
      {feedback?.length === 0 && <p className="mt-5 text-[15px] text-muted2">Nothing yet.</p>}
      <ul>
        {shown?.map((f) => (
          <li key={f.id} className="py-4 border-b border-white/10">
            <div className="flex items-baseline justify-between gap-4">
              <span className="display text-[21px]">{f.rating}</span>
              <span className="text-[13.5px] text-muted2 whitespace-nowrap">{formatDate(f.created_at)}</span>
            </div>
            <p className="mt-1.5 font-bold text-[15px]">
              {about(f)}
              {f.position && <span className="ml-2 font-mono font-medium text-[13px] text-muted">{f.position}</span>}
            </p>
            {f.comments && <p className="mt-1 text-[14.5px] text-muted leading-relaxed whitespace-pre-line break-words">{f.comments}</p>}
          </li>
        ))}
      </ul>
      {feedback?.length > SENT_SHOWN && (
        <button type="button" onClick={() => setShowAll((s) => !s)} aria-expanded={showAll} className="mt-4 font-bold text-[14px] underline underline-offset-[6px] decoration-white/30 hover:decoration-gold">
          {showAll ? 'Show fewer' : `Show all ${feedback.length}`}
        </button>
      )}
    </Section>
  )
}

export default Feedback
