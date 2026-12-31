import { useState } from 'react'
import { formatDate } from '../utils/dates'

// Up to this many are always shown. Beyond it, the list folds to four with a button for the rest.
const MAX_UNFOLDED = 5
const FOLDED = 4

// The live "who's on" board in the Home hero.
function OnlinePanel({ controllers, failed, nextEvent, onFocusSector }) {
  const [expanded, setExpanded] = useState(false)
  const count = controllers?.length ?? 0
  const folds = count > MAX_UNFOLDED
  const shown = folds && !expanded ? controllers.slice(0, FOLDED) : controllers

  let heading = 'Checking who is on'
  if (failed && !controllers) heading = "Can't reach VATSIM right now"
  else if (controllers) heading = count === 0 ? 'Nobody on frequency right now' : `${count} online now`

  return (
    <section aria-label="Controllers online" className="w-full max-w-[480px] rounded-[3px] border border-white/20 bg-[#0D1838]">
      <h2 className="flex items-center gap-3 px-4 py-2.5 font-extrabold text-[15px]">
        <span className={`w-2.5 h-2.5 ${count > 0 ? 'bg-teal' : 'border border-muted2'}`} aria-hidden="true" />
        {heading}
      </h2>

      {count > 0 && (
        <ul className="border-t border-white/15">
          {shown.map((c) => (
            <li
              key={c.callsign}
              onMouseEnter={() => c.sector && onFocusSector(c.sector)}
              onMouseLeave={() => c.sector && onFocusSector(null)}
              title={c.callsign}
              className="flex items-baseline gap-3 px-4 py-2 border-b border-white/10 last:border-b-0 text-[15px]"
            >
              <span className="font-bold whitespace-nowrap">{c.position}</span>
              <span className="flex-1 min-w-0 truncate text-[14px] text-muted2">{c.name}</span>
              <span className="font-mono font-medium text-teal">{c.frequency}</span>
            </li>
          ))}
        </ul>
      )}

      {folds && (
        <button type="button" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} className="w-full px-4 py-2 border-t border-white/15 text-left font-bold text-[14px] text-muted hover:text-ink">
          {expanded ? 'Show fewer' : `Show all ${count}`}
        </button>
      )}

      {controllers && count === 0 && nextEvent && (
        <p className="px-4 pb-3.5 -mt-1 text-[14px] text-muted2">
          Next event is <a href="#events" className="font-bold text-ink underline underline-offset-4 decoration-white/30 hover:decoration-gold">{nextEvent.title}</a>, {formatDate(nextEvent.date)}.
        </p>
      )}
    </section>
  )
}

export default OnlinePanel
