import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { Strip } from '../components/Strip'
import { BUTTON, Empty, Notice, Segments } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useOnline } from '../hooks/useOnline'
import { useRoster } from '../hooks/useRoster'
import { CERTIFICATIONS, setCertification } from '../utils/certifications'
import { hasMinimumRole } from '../utils/roles'

const RATING_ORDER = ['ADM', 'SUP', 'I3', 'I2', 'I1', 'C3', 'C2', 'C1', 'S3', 'S2', 'S1', 'OBS']

const byName = (a, b) => a.lname.localeCompare(b.lname) || a.fname.localeCompare(b.fname)
const byRating = (a, b) => RATING_ORDER.indexOf(a.rating) - RATING_ORDER.indexOf(b.rating) || byName(a, b)
// Inactive members go to the bottom whichever way the list is sorted
const inactiveLast = (sort) => (a, b) => (a.status === 'inactive') - (b.status === 'inactive') || sort(a, b)

function Roster({ membership }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { roster, loading, error, refetch } = useRoster()
  const { controllers } = useOnline()
  const isTrainer = hasMinimumRole(user?.zanRole, 'INS')

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('name')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(null)
  const [saveError, setSaveError] = useState(null)

  const inList = roster.filter((m) => m.membership === membership)
  const count = (type) => (loading ? null : roster.filter((m) => m.membership === type).length)

  const term = query.trim().toLowerCase()
  const members = inList
    .filter((m) => `${m.fname} ${m.lname}`.toLowerCase().includes(term) || String(m.cid).includes(term) || m.initials.toLowerCase() === term)
    .sort(inactiveLast(sort === 'rating' ? byRating : byName))

  const toggle = async (member, position) => {
    setSaveError(null)
    setSaving(`${member.cid}-${position}`)
    try {
      await setCertification(member.cid, position, !member.endorsements.includes(position))
      await refetch()
    } catch (err) {
      setSaveError(`${position} for ${member.fname} ${member.lname} wasn't changed. ${err.message}`)
    }
    setSaving(null)
  }

  return (
    <div className="min-h-screen flex flex-col bg-navy text-ink font-mulish">
      <Navbar />

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 sm:px-10 pt-8 sm:pt-12 pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="display text-[clamp(60px,10vw,132px)]">Roster</h1>
          <Segments
            label="Controllers to show"
            value={membership}
            onChange={(v) => navigate(v === 'home' ? '/roster' : '/roster/visiting')}
            options={[
              { value: 'home', label: 'Home', count: count('home') },
              { value: 'visit', label: 'Visiting', count: count('visit') },
            ]}
          />
        </div>

        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row flex-wrap gap-3 sm:items-center">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, CID or initials"
            aria-label="Search the roster by name, CID or initials"
            className="w-full sm:w-[320px] rounded-[3px] bg-white/[0.05] border border-white/25 px-3.5 py-2.5 text-[16px] placeholder:text-muted2 focus:outline-none focus:border-gold"
          />
          <Segments
            label="Sort by"
            value={sort}
            onChange={setSort}
            options={[{ value: 'name', label: 'By name' }, { value: 'rating', label: 'By rating' }]}
          />
          {isTrainer && (
            <button
              type="button"
              aria-pressed={editing}
              onClick={() => setEditing((e) => !e)}
              className={`${BUTTON} sm:ml-auto ${editing ? 'bg-gold text-navy hover:bg-goldLight' : 'border border-white/30 hover:border-gold hover:text-gold'}`}
            >
              {editing ? 'Done editing' : 'Edit certifications'}
            </button>
          )}
        </div>

        {editing && <Notice tone="success">Click a box to give or take away a certification. Each change saves straight away.</Notice>}
        {saveError && <Notice>{saveError}</Notice>}
        {error && <Notice>{error}</Notice>}
        {loading && <Empty>Loading the roster...</Empty>}
        {!loading && !error && members.length === 0 && (
          <Empty>{term ? 'Nobody on this list matches that. Check the other list, or try their CID.' : 'Nobody is on this list yet.'}</Empty>
        )}

        {members.length > 0 && (
          <div className="mt-7">
            <div aria-hidden="true" className="hidden md:flex pl-3 pb-2.5 text-[13.5px] font-bold text-muted2">
              <div className="flex-1 grid grid-cols-[74px_minmax(0,1.3fr)_74px_minmax(0,1fr)]">
                <span className="text-center">Initials</span><span className="px-4">Controller</span><span className="text-center">Rating</span><span className="px-4">Role</span>
              </div>
              <div className="w-[330px] flex-none grid grid-cols-3 text-center">
                {CERTIFICATIONS.map((c) => <span key={c}>{c}</span>)}
              </div>
            </div>
            <ul className="space-y-[5px]">
              {members.map((m) => (
                <Strip
                  key={m.cid}
                  member={m}
                  online={controllers?.find((c) => c.cid === m.cid)}
                  to={isTrainer ? `/roster/member/${m.cid}` : null}
                  editing={editing && isTrainer}
                  saving={saving}
                  onToggle={toggle}
                />
              ))}
            </ul>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default Roster
