import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { BigStrip } from '../components/BigStrip'
import { CertificationTile } from '../components/CertificationTile'
import { FeedbackEntry } from '../components/FeedbackEntry'
import { BUTTON, Empty, FIELD, Notice, PRIMARY, Section } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useOnline } from '../hooks/useOnline'
import { useRoster } from '../hooks/useRoster'
import { apiGet, apiPut, apiSend } from '../utils/api'
import { CERTIFICATIONS, setCertification } from '../utils/certifications'
import { ALL_ROLES, getRoleLevel, hasMinimumRole, roleName } from '../utils/roles'
import { toneForRole } from '../utils/tones'


function RosterMember() {
  const { cid } = useParams()
  const { user } = useAuth()
  const { roster, loading, error, refetch } = useRoster()
  const { controllers } = useOnline()
  const member = roster.find((m) => String(m.cid) === cid)

  const canManage = hasMinimumRole(user?.zanRole, 'TA')

  return (
    <div className="min-h-screen flex flex-col bg-navy text-ink font-mulish">
      <Navbar />
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 sm:px-10 pt-6 sm:pt-8 pb-20">
        <Link to={member?.membership === 'visit' ? '/roster/visiting' : '/roster'} className="inline-block py-2 font-bold text-[14.5px] text-muted hover:text-ink underline underline-offset-[6px] decoration-white/30 hover:decoration-gold">
          Back to the roster
        </Link>

        {error && <Notice>{error}</Notice>}
        {loading && <Empty>Loading controller...</Empty>}
        {!loading && !error && !member && <Empty>Nobody on the ZAN roster has the CID {cid}.</Empty>}

        {member && (
          <>
            <BigStrip
              name={`${member.fname} ${member.lname}`}
              cid={member.cid}
              initials={member.initials}
              rating={member.rating}
              role={member.role}
              facts={[member.membership === 'home' ? 'Home controller' : 'Visiting controller', ...member.roles.map(roleName)]}
              inactive={member.status === 'inactive'}
              online={controllers?.find((c) => c.cid === member.cid)}
            />
            <div className={`mt-12 sm:mt-16 grid gap-x-16 gap-y-14 ${canManage ? 'lg:grid-cols-[minmax(0,1fr)_380px]' : ''}`}>
              <div className="min-w-0 space-y-14">
                <Certifications member={member} onChange={refetch} />
                {canManage && <Feedback cid={member.cid} isSelf={member.cid === user.cid} />}
              </div>
              {canManage && <Manage key={member.cid} member={member} user={user} onChange={refetch} />}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}

function Certifications({ member, onChange }) {
  const [saving, setSaving] = useState(null)
  const [error, setError] = useState(null)

  const change = async (position, certified) => {
    setError(null)
    setSaving(position)
    try {
      await setCertification(member.cid, position, certified)
      await onChange()
    } catch (err) {
      setError(`${position} wasn't changed. ${err.message}`)
    }
    setSaving(null)
  }

  return (
    <Section title="Certifications">
      {error && <Notice>{error}</Notice>}
      <ul className="mt-6 grid sm:grid-cols-3 gap-[5px]">
        {CERTIFICATIONS.map((position) => {
          const held = member.endorsements.includes(position)
          return (
            <CertificationTile key={position} position={position} held={held}>
              <button
                type="button"
                disabled={saving !== null}
                onClick={() => change(position, !held)}
                aria-label={held ? `Remove ${position}` : `Certify for ${position}`}
                className={`${BUTTON} border ${held ? 'border-navy/50 hover:bg-navy hover:text-ink' : 'border-white/30 hover:border-teal hover:text-teal'}`}
              >
                {saving === position ? 'Saving...' : held ? 'Remove' : 'Certify'}
              </button>
            </CertificationTile>
          )
        })}
      </ul>
    </Section>
  )
}

function Feedback({ cid, isSelf }) {
  const [feedback, setFeedback] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiGet(`/api/feedback/controller/${cid}`)
      .then((data) => { if (!cancelled) setFeedback(data) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [cid])

  return (
    <Section title="Feedback">
      {failed && <Notice>Feedback didn't load. Refresh the page to try again.</Notice>}
      {feedback?.length === 0 && <Empty>{isSelf ? 'Nothing has been published to you yet.' : 'No accepted feedback yet. New feedback waits in the staff dashboard.'}</Empty>}
      <ul>
        {feedback?.map((f) => (
          <FeedbackEntry key={f.id} feedback={f}>
            {f.status === 'published' ? 'The controller can see this.' : <span className="text-gold">Staff only, not shown to the controller.</span>}
          </FeedbackEntry>
        ))}
      </ul>
    </Section>
  )
}

// TA and above. Roles need DATM or above, the same as the API.
function Manage({ member, user, onChange }) {
  const [initials, setInitials] = useState(member.initials)
  const [newRole, setNewRole] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  // Runs one change, then reloads the roster so the whole page shows the saved result.
  const save = async (request, saved) => {
    setBusy(true)
    setMessage(null)
    try {
      await request()
      await onChange()
      setMessage({ tone: 'success', text: saved })
    } catch (err) {
      setMessage({ tone: 'error', text: err.message })
    }
    setBusy(false)
  }

  const isSelf = member.cid === user.cid
  const inactive = member.status === 'inactive'
  const canManageRoles = hasMinimumRole(user.zanRole, 'DATM') && !isSelf
  const below = (role) => getRoleLevel(role) < getRoleLevel(user.zanRole)
  const available = ALL_ROLES.filter((r) => below(r) && !member.roles.includes(r))

  return (
    <aside className="lg:row-span-1">
      <Section title="Manage">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}

        <div className="py-6 border-b border-white/10">
          <h3 className="font-extrabold text-[16px]">Status</h3>
          <p className="mt-1.5 text-[14.5px] text-muted2 leading-relaxed">
            {inactive ? 'Marked inactive. They sit at the bottom of the roster.' : 'Active on the roster.'}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => save(() => apiPut('/api/roster/status', { cid: member.cid, status: inactive ? 'active' : 'inactive' }), inactive ? 'Marked active.' : 'Marked inactive.')}
            className={`${BUTTON} mt-3.5 border border-white/30 hover:border-gold hover:text-gold`}
          >
            {inactive ? 'Mark active' : 'Mark inactive'}
          </button>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); save(() => apiPut('/api/roster/initials', { cid: member.cid, initials }), `Initials changed to ${initials}.`) }}
          className="py-6 border-b border-white/10"
        >
          <label htmlFor="initials" className="font-extrabold text-[16px]">Operating initials</label>
          <div className="mt-3 flex gap-2.5">
            <input
              id="initials"
              value={initials}
              onChange={(e) => setInitials(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              maxLength={2}
              autoComplete="off"
              className={`${FIELD} w-[84px] text-center font-mono font-medium`}
            />
            <button type="submit" disabled={busy || initials.length !== 2 || initials === member.initials} className={PRIMARY}>Save initials</button>
          </div>
        </form>

        {canManageRoles && (
          <div className="py-6">
            <h3 className="font-extrabold text-[16px]">Staff roles</h3>
            {member.roles.length === 0 && <p className="mt-1.5 text-[14.5px] text-muted2">None.</p>}
            <ul className="mt-2">
              {member.roles.map((role) => (
                <li key={role} className="py-2 flex items-center justify-between gap-3 text-[15.5px]">
                  <span className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 ${toneForRole(role).band}`} aria-hidden="true" />
                    {roleName(role)}
                  </span>
                  {below(role) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => save(() => apiSend('DELETE', '/api/roster/roles', { cid: member.cid, role }), `${roleName(role)} removed.`)}
                      aria-label={`Remove ${roleName(role)}`}
                      className="font-bold text-[14px] text-red-300 underline underline-offset-4 decoration-red-300/40 hover:decoration-red-300"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {available.length > 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  save(() => apiSend('POST', '/api/roster/roles', { cid: member.cid, role: newRole }), `${roleName(newRole)} added.`).then(() => setNewRole(''))
                }}
                className="mt-3 flex gap-2.5"
              >
                <select aria-label="Role to add" value={newRole} onChange={(e) => setNewRole(e.target.value)} className={`${FIELD} flex-1 min-w-0 [&>option]:bg-navy`}>
                  <option value="">Choose a role</option>
                  {available.map((r) => <option key={r} value={r}>{roleName(r)}</option>)}
                </select>
                <button type="submit" disabled={busy || !newRole} className={PRIMARY}>Add role</button>
              </form>
            )}
            <p className="mt-4 text-[13.5px] text-muted2 leading-relaxed">
              Roles they hold on VATUSA come back the next time they log in. Remove those on VATUSA first.
            </p>
          </div>
        )}
      </Section>
    </aside>
  )
}

export default RosterMember
