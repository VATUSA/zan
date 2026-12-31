import { useState } from 'react'
import { apiPut } from '../../utils/api'
import { timeAgo } from '../../utils/dates'
import { BUTTON, Empty, Notice, ReadOnly } from '../ui'

// Visiting applications still waiting on a decision, longest wait first.
function ApplicationQueue({ applications, onChange, canDecide }) {
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  const decide = async (application, status, note) => {
    setError(null)
    setDone(null)
    try {
      await apiPut(`/api/apply/${application.id}/status`, { status, note })
      setDone({ name: `${application.fname} ${application.lname}`, status })
    } catch (err) {
      setError(err.message)
    }
    // Reload either way: a refusal usually means someone else has already decided it.
    onChange()
  }

  return (
    <>
      {error && <Notice>{error}</Notice>}
      {done && (
        <Notice tone="success">
          {done.status === 'approved'
            ? <>{done.name} is accepted, and can see that on the Apply page. They still need adding as a visitor on <a href="https://www.vatusa.net" target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">VATUSA</a>, which is where our roster comes from.</>
            : <>{done.name} is declined, and can see that on the Apply page.</>}
        </Notice>
      )}
      {!canDecide && applications.length > 0 && <ReadOnly>Training Admins and above accept or decline these.</ReadOnly>}
      {applications.length === 0 && <Empty>Nobody is waiting. Accepted and declined applications are in the archive.</Empty>}
      <ul>
        {applications.map((a) => <Application key={a.id} application={a} onDecide={decide} canDecide={canDecide} />)}
      </ul>
    </>
  )
}

function Application({ application: a, onDecide, canDecide }) {
  const [choice, setChoice] = useState(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const accepting = choice === 'approved'

  const confirm = async (e) => {
    e.preventDefault()
    setSaving(true)
    await onDecide(a, choice, note)
    setSaving(false)
  }

  return (
    <li className="py-6 border-b border-white/10 grid gap-x-8 gap-y-5 md:grid-cols-[84px_minmax(0,1fr)_auto]">
      <div className="flex md:block items-baseline gap-3">
        <div className="display text-[38px]">{a.rating || 'N/A'}</div>
        <div className="md:mt-1.5 eyebrow text-muted2">{a.facility || 'No facility'}</div>
      </div>

      <div className="min-w-0">
        <h3 className="font-extrabold text-[18px]">{a.fname} {a.lname}</h3>
        <p className="mt-1 font-mono text-[12.5px] text-muted2">CID {a.cid} · applied {timeAgo(a.created_at)}</p>
        {a.reason
          ? <p className="mt-3 max-w-[65ch] text-[15px] text-muted leading-relaxed whitespace-pre-line break-words">{a.reason}</p>
          : <p className="mt-3 text-[15px] text-muted3">No reason given.</p>}
      </div>

      {canDecide && !choice && (
        <div className="flex gap-2.5 md:self-start">
          <button type="button" onClick={() => setChoice('approved')} className={`${BUTTON} flex-1 md:flex-none bg-teal text-navy hover:brightness-110`}>Accept</button>
          <button type="button" onClick={() => setChoice('denied')} className={`${BUTTON} flex-1 md:flex-none border border-white/30 hover:border-red-300 hover:text-red-200`}>Decline</button>
        </div>
      )}

      {canDecide && choice && (
        <form onSubmit={confirm} className={`md:col-start-2 md:col-span-2 border-l-[3px] pl-5 ${accepting ? 'border-teal' : 'border-red-400'}`}>
          <label className="block font-bold text-[14.5px]" htmlFor={`note-${a.id}`}>
            {accepting ? 'Accept' : 'Decline'} {a.fname}? Add a note if it helps (optional)
          </label>
          <textarea
            id={`note-${a.id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            rows={2}
            autoFocus
            className="mt-2.5 w-full max-w-[620px] rounded-[3px] bg-white/[0.05] border border-white/25 px-3.5 py-2.5 text-[15px] text-ink focus:outline-none focus:border-gold"
          />
          <p className="mt-1.5 text-[13px] text-muted2">Only staff see this note. The applicant sees the decision on the Apply page.</p>
          <div className="mt-4 flex gap-2.5">
            <button type="submit" disabled={saving} className={`${BUTTON} ${accepting ? 'bg-teal text-navy hover:brightness-110' : 'bg-red-400 text-navy hover:brightness-110'}`}>
              {saving ? 'Saving...' : accepting ? 'Accept application' : 'Decline application'}
            </button>
            <button type="button" disabled={saving} onClick={() => setChoice(null)} className={`${BUTTON} text-muted hover:text-ink`}>Cancel</button>
          </div>
        </form>
      )}
    </li>
  )
}

export default ApplicationQueue
