import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../utils/api'
import { hasMinimumRole } from '../utils/roles'

const ROW = 'grid grid-cols-[52px_minmax(0,1fr)_auto] gap-x-4 items-center py-3.5'

function UserSearch() {
  const { user } = useAuth()
  // Member pages open from Instructor up, so mentors get the results without links.
  const canOpenMembers = hasMinimumRole(user?.zanRole, 'INS')
  const [query, setQuery] = useState('')
  // The last finished search. Keeping its term alongside the results means "are we still
  // searching?" can be worked out by comparing it to the box, with no separate flags.
  const [found, setFound] = useState({ term: '', members: [], failed: false })

  const term = query.trim()
  const active = term.length >= 2
  const searching = active && found.term !== term

  useEffect(() => {
    if (!active) return
    let cancelled = false
    // Wait 300ms after the last keystroke before searching
    const timer = setTimeout(() => {
      apiGet(`/api/admin/users?q=${encodeURIComponent(term)}`)
        .then((members) => { if (!cancelled) setFound({ term, members, failed: false }) })
        .catch(() => { if (!cancelled) setFound({ term, members: [], failed: true }) })
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [term, active])

  return (
    <div className="mt-6">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Name, CID or initials"
        aria-label="Search the roster by name, CID or initials"
        className="w-full max-w-[520px] rounded-[3px] bg-white/[0.05] border border-white/25 px-4 py-3 text-[16px] text-ink placeholder:text-muted2 focus:outline-none focus:border-gold"
      />

      <p className="mt-4 min-h-[22px] text-muted2 text-[14.5px]" role="status">
        {!active && 'Type at least two characters to search the ZAN roster.'}
        {searching && 'Searching...'}
        {active && !searching && found.failed && "The search didn't work. VATUSA may not be responding."}
        {active && !searching && !found.failed && found.members.length === 0 && 'No one on the ZAN roster matches that.'}
      </p>

      {active && !searching && (
        <ul className="mt-2 border-t border-white/10">
          {found.members.map((m) => (
            <li key={m.cid} className="border-b border-white/10">
              {canOpenMembers
                ? <Link to={`/roster/member/${m.cid}`} className={`group ${ROW} hover:bg-white/[0.03]`}><Member member={m} /></Link>
                : <div className={ROW}><Member member={m} /></div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Member({ member: m }) {
  return (
    <>
      <span className="display text-[24px]">{m.rating}</span>
      <span className="min-w-0">
        <span className="font-extrabold text-[16px] group-hover:text-gold">{m.fname} {m.lname}</span>
        <span className="block mt-0.5 text-[13.5px] text-muted2">
          {m.cid}, {m.membership === 'home' ? 'home' : 'visitor'}
          {m.endorsements.length > 0 && `, ${m.endorsements.join(', ')}`}
        </span>
      </span>
      <span className="flex items-center gap-4 font-mono font-medium text-[13px]">
        {m.role && <span className="text-gold">{m.role}</span>}
        {m.initials && <span className="text-muted">{m.initials}</span>}
      </span>
    </>
  )
}

export default UserSearch
