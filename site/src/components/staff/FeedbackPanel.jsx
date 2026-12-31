import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useRoster } from '../../hooks/useRoster'
import { apiPut } from '../../utils/api'
import { formatDate } from '../../utils/dates'
import { hasMinimumRole } from '../../utils/roles'
import { BUTTON, Empty, Notice, ReadOnly, Segments } from '../ui'

const RATING_TONE = { Excellent: 'text-teal', Good: 'text-ink', Fair: 'text-gold', Poor: 'text-red-300' }

const OUTCOMES = {
  published: { label: 'Published', dot: 'bg-teal' },
  private: { label: 'Not published', dot: 'bg-gold' },
  declined: { label: 'Declined', dot: 'bg-red-400' },
}

// The choices for one piece of feedback. General feedback isn't about anyone, so there is
// nobody to publish it to and accepting it is just "accept".
const choicesFor = (f) => [
  ...(f.controller_cid ? [{ status: 'published', label: 'Accept and publish', style: 'bg-teal text-navy hover:brightness-110' }] : []),
  f.controller_cid
    ? { status: 'private', label: "Accept, don't publish", style: 'border border-white/30 hover:border-gold hover:text-gold' }
    : { status: 'private', label: 'Accept', style: 'bg-teal text-navy hover:brightness-110' },
  { status: 'declined', label: 'Decline', style: 'border border-white/30 hover:border-red-300 hover:text-red-200' },
]

function FeedbackPanel({ feedback, onChange, reviewed, canDecide }) {
  const { user } = useAuth()
  const { roster } = useRoster()
  const [outcome, setOutcome] = useState('all')
  const [error, setError] = useState(null)
  const [last, setLast] = useState(null)
  // Member pages open from Instructor up, so mentors get the name as plain text.
  const canOpenMembers = hasMinimumRole(user?.zanRole, 'INS')

  const nameOf = (f) => {
    if (!f.controller_cid) return f.position ? 'Controller not named' : 'General feedback'
    const m = roster.find((r) => r.cid === f.controller_cid)
    return m ? `${m.fname} ${m.lname}` : `Controller ${f.controller_cid}`
  }

  const decide = async (f, status) => {
    setError(null)
    setLast(null)
    try {
      await apiPut(`/api/feedback/${f.id}/status`, { from: f.status, status })
      setLast({ feedback: f, status })
    } catch (err) {
      setError(err.message)
    }
    // Reload either way: a refusal usually means someone else got there first.
    onChange()
  }

  const shown = reviewed && outcome !== 'all' ? feedback.filter((f) => f.status === outcome) : feedback

  return (
    <>
      {error && <Notice>{error}</Notice>}
      {last && (
        <Notice tone="success">
          {describe(last.status, last.feedback, nameOf(last.feedback))}{' '}
          <button type="button" onClick={() => decide({ ...last.feedback, status: last.status }, last.feedback.status)} className="ml-1 font-bold underline underline-offset-4">Undo</button>
        </Notice>
      )}
      {!canDecide && !reviewed && feedback.length > 0 && <ReadOnly>Training Admins and above accept or decline these.</ReadOnly>}

      {reviewed && feedback.length > 0 && (
        <div className="mt-6 -mx-6 px-6 sm:mx-0 sm:px-0 overflow-x-auto">
          <Segments
            label="Outcome"
            value={outcome}
            onChange={setOutcome}
            options={[{ value: 'all', label: 'All' }, ...Object.entries(OUTCOMES).map(([value, o]) => ({ value, label: o.label }))]}
          />
        </div>
      )}

      {shown.length === 0 && (
        <Empty>{!reviewed ? 'No new feedback.' : feedback.length === 0 ? 'No feedback has been reviewed yet.' : 'Nothing with that outcome.'}</Empty>
      )}

      <ul>
        {shown.map((f) => (
          <Item key={f.id} feedback={f} name={nameOf(f)} linked={canOpenMembers && f.controller_cid} canDecide={canDecide} onDecide={(status) => decide(f, status)} />
        ))}
      </ul>
    </>
  )
}

function describe(status, feedback, name) {
  if (status === 'new') return 'Moved back to new.'
  if (status === 'declined') return 'Declined. Nobody outside staff will see it.'
  if (status === 'published') return `Published. ${name} can see it on their profile now.`
  return feedback.controller_cid ? `Accepted for staff only. ${name} won't see it.` : 'Accepted.'
}

function Item({ feedback: f, name, linked, canDecide, onDecide }) {
  const [changing, setChanging] = useState(false)
  const outcome = OUTCOMES[f.status]
  const choices = choicesFor(f).filter((c) => c.status !== f.status)

  return (
    <li className="py-6 border-b border-white/10 grid gap-x-8 gap-y-4 md:grid-cols-[130px_minmax(0,1fr)]">
      <div className={`display text-[26px] ${RATING_TONE[f.rating] ?? 'text-ink'}`}>{f.rating}</div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
          <p className="font-extrabold text-[17px]">
            {linked
              ? <Link to={`/roster/member/${f.controller_cid}`} className="underline underline-offset-4 decoration-white/30 hover:decoration-gold">{name}</Link>
              : name}
            {f.position && <span className="ml-2.5 font-mono font-medium text-[13px] text-muted">{f.position}</span>}
          </p>
          {outcome && (
            <p className="flex items-center gap-2 text-[14px]">
              <span className={`w-2 h-2 ${outcome.dot}`} aria-hidden="true" />
              <span className="font-bold">{f.controller_cid || f.status === 'declined' ? outcome.label : 'Accepted'}</span>
            </p>
          )}
        </div>
        {f.comments && <p className="mt-2 max-w-[65ch] text-[15.5px] text-muted leading-relaxed whitespace-pre-line break-words">{f.comments}</p>}
        <p className="mt-2.5 text-[13.5px] text-muted2 leading-relaxed">
          {/* The API leaves the pilot out of feedback about the person looking */}
          {f.pilot_name ? `From ${f.pilot_name} (${f.pilot_cid})` : 'From a pilot'}, {formatDate(f.created_at)}.
          {f.decided_by_name && ` Decided by ${f.decided_by_name}, ${formatDate(f.decided_at)}.`}
        </p>

        {canDecide && (!outcome || changing) && (
          <div className="mt-4 flex flex-col sm:flex-row flex-wrap gap-2.5">
            {choices.map((c) => (
              <button key={c.status} type="button" onClick={() => onDecide(c.status)} className={`${BUTTON} ${c.style}`}>{c.label}</button>
            ))}
            {outcome && <button type="button" onClick={() => onDecide('new')} className={`${BUTTON} border border-white/30 hover:border-gold hover:text-gold`}>Move back to new</button>}
            {outcome && <button type="button" onClick={() => setChanging(false)} className={`${BUTTON} text-muted hover:text-ink`}>Cancel</button>}
          </div>
        )}
        {canDecide && outcome && !changing && (
          <button type="button" onClick={() => setChanging(true)} className="mt-3 font-bold text-[14px] underline underline-offset-[6px] decoration-white/30 hover:decoration-gold">Change decision</button>
        )}
      </div>
    </li>
  )
}

export default FeedbackPanel
