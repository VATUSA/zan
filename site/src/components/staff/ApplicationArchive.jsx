import { useState } from 'react'
import { apiPut } from '../../utils/api'
import { formatDate } from '../../utils/dates'
import { BUTTON, Empty, Notice, Outcome, Segments } from '../ui'

const COLUMNS = 'md:grid-cols-[minmax(0,1.6fr)_70px_80px_120px_minmax(0,1.1fr)_120px_20px]'

// Every application that's been accepted or declined. Rows open to show the full story.
function ApplicationArchive({ applications, onChange, canDecide }) {
  const [outcome, setOutcome] = useState('all')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(null)
  const [error, setError] = useState(null)
  const [reopened, setReopened] = useState(null)

  const term = query.trim().toLowerCase()
  const matches = applications.filter((a) =>
    (outcome === 'all' || a.status === outcome) &&
    (`${a.fname} ${a.lname}`.toLowerCase().includes(term) || String(a.cid).includes(term))
  )

  const reopen = async (a) => {
    setError(null)
    setReopened(null)
    try {
      await apiPut(`/api/apply/${a.id}/status`, { status: 'pending' })
      setReopened(`${a.fname} ${a.lname}`)
      setOpenId(null)
    } catch (err) {
      setError(err.message)
    }
    onChange()
  }

  if (applications.length === 0 && !reopened) {
    return <Empty>The archive is empty. Applications land here once they've been accepted or declined.</Empty>
  }

  return (
    <>
      <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name or CID"
          aria-label="Search the archive by name or CID"
          className="flex-1 sm:max-w-[320px] rounded-[3px] bg-white/[0.05] border border-white/25 px-3.5 py-2.5 text-[15px] placeholder:text-muted2 focus:outline-none focus:border-gold"
        />
        <div className="sm:ml-auto">
          <Segments
            label="Outcome"
            value={outcome}
            onChange={setOutcome}
            options={[{ value: 'all', label: 'All' }, { value: 'approved', label: 'Accepted' }, { value: 'denied', label: 'Declined' }]}
          />
        </div>
      </div>

      {error && <Notice>{error}</Notice>}
      {reopened && <Notice tone="success">{reopened} is back in the pending queue.</Notice>}

      {matches.length === 0 ? <Empty>Nothing in the archive matches that.</Empty> : (
        <div className="mt-6">
          <div className={`hidden md:grid ${COLUMNS} gap-x-4 pb-3 border-b border-white/20 text-[13px] font-bold text-muted2`}>
            <span>Applicant</span><span>Rating</span><span>From</span><span>Outcome</span><span>Decided by</span><span>Date</span><span />
          </div>
          <ul>
            {matches.map((a) => (
              <ArchiveRow
                key={a.id}
                application={a}
                canDecide={canDecide}
                open={openId === a.id}
                onToggle={() => setOpenId(openId === a.id ? null : a.id)}
                onReopen={() => reopen(a)}
              />
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function ArchiveRow({ application: a, canDecide, open, onToggle, onReopen }) {
  const [confirming, setConfirming] = useState(false)
  const decidedBy = a.decided_by_name || 'Not recorded'
  const detailId = `archive-${a.id}`

  return (
    <li className="border-b border-white/10">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={detailId}
        className={`w-full text-left grid grid-cols-[minmax(0,1fr)_auto] ${COLUMNS} gap-x-4 gap-y-1 items-center py-4 hover:bg-white/[0.03]`}
      >
        <span className="min-w-0">
          <span className="block font-extrabold text-[16px] truncate">{a.fname} {a.lname}</span>
          <span className="block font-mono text-[12px] text-muted2">{a.cid}<span className="md:hidden"> · {a.rating} · {a.facility}</span></span>
        </span>
        <span className="hidden md:block display text-[21px]">{a.rating}</span>
        <span className="hidden md:block text-[14.5px] text-muted">{a.facility}</span>
        <Outcome status={a.status} />
        <span className="text-[14px] text-muted truncate">{a.decided_by_name && <span className="md:hidden">By </span>}{decidedBy}</span>
        <span className="text-[13.5px] text-muted2 text-right md:text-left">{a.decided_at ? formatDate(a.decided_at) : 'No date'}</span>
        <svg className={`hidden md:block w-3 text-muted2 ${open ? 'rotate-180' : ''}`} viewBox="0 0 12 8" fill="none" aria-hidden="true">
          <path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>

      {open && (
        <div id={detailId} className="pb-7 pt-1 grid gap-6 md:grid-cols-2 md:gap-12 text-[15px] leading-relaxed">
          <div>
            <h4 className="font-bold text-[13px] text-muted2">Why they applied</h4>
            <p className="mt-1.5 text-muted whitespace-pre-line break-words">{a.reason || 'No reason given.'}</p>
            <p className="mt-3 text-[13.5px] text-muted2">
              Applied {formatDate(a.created_at)}
              {a.email && <> · <a href={`mailto:${a.email}`} className="underline underline-offset-4 hover:text-ink break-all">{a.email}</a></>}
            </p>
          </div>
          <div>
            <h4 className="font-bold text-[13px] text-muted2">Staff note</h4>
            <p className="mt-1.5 text-muted whitespace-pre-line break-words">{a.decision_note || 'No note left.'}</p>
            {canDecide && (confirming ? (
              <div className="mt-4">
                <p className="text-[14px]">Reopening removes this decision and its note.</p>
                <div className="mt-3 flex gap-2.5">
                  <button type="button" onClick={onReopen} className={`${BUTTON} bg-gold hover:bg-goldLight text-navy`}>Reopen application</button>
                  <button type="button" onClick={() => setConfirming(false)} className={`${BUTTON} text-muted hover:text-ink`}>Cancel</button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="mt-4 font-bold text-[14px] underline underline-offset-[6px] decoration-white/30 hover:decoration-gold">
                Move back to pending
              </button>
            ))}
          </div>
        </div>
      )}
    </li>
  )
}

export default ApplicationArchive
