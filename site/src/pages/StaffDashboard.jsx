import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import UserSearch from '../components/UserSearch'
import ApplicationQueue from '../components/staff/ApplicationQueue'
import ApplicationArchive from '../components/staff/ApplicationArchive'
import FeedbackPanel from '../components/staff/FeedbackPanel'
import { Empty, Notice, Outcome, PanelHeading, Segments } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../utils/api'
import { formatDate, timeAgo } from '../utils/dates'
import { JUNIOR_STAFF, hasMinimumRole } from '../utils/roles'

const VIEWS = ['overview', 'applications', 'feedback', 'members']

function StaffDashboard() {
  const { user } = useAuth()
  // Every staff role can open the dashboard, but training staff don't see applications. The API
  // enforces all of these limits too.
  const canSeeApplications = hasMinimumRole(user?.zanRole, JUNIOR_STAFF)
  const canDecide = hasMinimumRole(user?.zanRole, 'TA')
  const canManageEvents = hasMinimumRole(user?.zanRole, 'EC')

  // The view lives in the URL, so refresh, back and shared links all land in the same place.
  const [params, setParams] = useSearchParams()
  const requested = params.get('view')
  const allowed = VIEWS.includes(requested) && (requested !== 'applications' || canSeeApplications)
  const view = allowed ? requested : 'overview'
  const archived = params.get('show') === 'archive'
  const go = (nextView, show) => setParams({ view: nextView, ...(show && { show }) })

  const [stats, setStats] = useState(null)
  const [pending, setPending] = useState(null)
  const [archive, setArchive] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [failed, setFailed] = useState({})

  const load = useCallback(() => {
    const fetchInto = (key, path, set) =>
      apiGet(path)
        .then((data) => { set(data); setFailed((f) => ({ ...f, [key]: false })) })
        .catch(() => setFailed((f) => ({ ...f, [key]: true })))
    fetchInto('members', '/api/admin/stats', setStats)
    if (canSeeApplications) {
      fetchInto('pending applications', '/api/apply/pending', setPending)
      fetchInto('archive', '/api/apply/archive', setArchive)
    }
    fetchInto('feedback', '/api/feedback', setFeedback)
  }, [canSeeApplications])

  useEffect(load, [load])

  const newFeedback = feedback?.filter((f) => f.status === 'new')
  const oldFeedback = feedback?.filter((f) => f.status !== 'new')
  const failures = Object.keys(failed).filter((k) => failed[k])

  const nav = [
    { id: 'overview', label: 'Overview' },
    ...(canSeeApplications ? [{ id: 'applications', label: 'Applications', count: pending?.length }] : []),
    { id: 'feedback', label: 'Feedback', count: newFeedback?.length },
    { id: 'members', label: 'Members' },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-navy text-ink font-mulish">
      <Navbar />

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 sm:px-10 pt-8 sm:pt-12 pb-20">
        <h1 className="display text-[clamp(44px,7vw,88px)]">Staff dashboard</h1>

        <div className="mt-8 sm:mt-12 grid lg:grid-cols-[210px_minmax(0,1fr)] gap-x-16 gap-y-10">
          <nav aria-label="Staff dashboard" className="lg:sticky lg:top-28 lg:self-start -mx-6 px-6 sm:mx-0 sm:px-0 overflow-x-auto">
            <ul className="flex lg:block border-b lg:border-b-0 border-white/15 min-w-max lg:min-w-0">
              {nav.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => go(n.id)}
                    aria-current={view === n.id ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3.5 sm:px-4 py-3 text-[15px] font-bold border-b-[3px] lg:border-b-0 lg:border-l-[3px] ${
                      view === n.id ? 'border-gold text-ink' : 'border-transparent lg:border-white/10 text-muted2 hover:text-ink'
                    }`}
                  >
                    {n.label}
                    {n.count > 0 && <span className="lg:ml-auto font-mono font-medium text-[12px] px-1.5 py-0.5 rounded-[2px] bg-gold text-navy">{n.count}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <ul className="hidden lg:block mt-8 pl-[19px] space-y-3 text-[14px] font-semibold text-muted2">
              {canDecide && <li><Link to="/files/admin" className="hover:text-ink">Manage files</Link></li>}
              <li><Link to="/events" className="hover:text-ink">{canManageEvents ? 'Manage events' : 'Events'}</Link></li>
              <li><Link to="/roster" className="hover:text-ink">Roster</Link></li>
            </ul>
          </nav>

          <div className="min-w-0">
            {failures.length > 0 && (
              <div className="mb-8 -mt-5"><Notice>Couldn't load: {failures.join(', ')}. Refresh to try again.</Notice></div>
            )}

            {view === 'overview' && (
              <Overview stats={stats} pending={pending} archive={archive} newFeedback={newFeedback} go={go} canDecide={canDecide} canSeeApplications={canSeeApplications} />
            )}

            {view === 'applications' && (
              <section>
                <PanelHeading title="Applications">
                  <Segments
                    label="Applications to show"
                    value={archived ? 'archive' : 'pending'}
                    onChange={(v) => go('applications', v === 'archive' ? 'archive' : undefined)}
                    options={[
                      { value: 'pending', label: 'Pending', count: pending?.length },
                      { value: 'archive', label: 'Archive', count: archive?.length },
                    ]}
                  />
                </PanelHeading>
                {archived
                  ? archive && <ApplicationArchive applications={archive} onChange={load} canDecide={canDecide} />
                  : pending && <ApplicationQueue applications={pending} onChange={load} canDecide={canDecide} />}
              </section>
            )}

            {view === 'feedback' && (
              <section>
                <PanelHeading title="Feedback">
                  <Segments
                    label="Feedback to show"
                    value={archived ? 'archive' : 'new'}
                    onChange={(v) => go('feedback', v === 'archive' ? 'archive' : undefined)}
                    options={[
                      { value: 'new', label: 'New', count: newFeedback?.length },
                      { value: 'archive', label: 'Reviewed', count: oldFeedback?.length },
                    ]}
                  />
                </PanelHeading>
                {feedback && <FeedbackPanel feedback={archived ? oldFeedback : newFeedback} reviewed={archived} onChange={load} canDecide={canDecide} />}
              </section>
            )}

            {view === 'members' && (
              <section>
                <PanelHeading title="Members" />
                <UserSearch />
              </section>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function Overview({ stats, pending, archive, newFeedback, go, canDecide, canSeeApplications }) {
  const loaded = newFeedback && (pending || !canSeeApplications)
  const waiting = loaded ? (pending?.length ?? 0) + newFeedback.length : 0

  return (
    <>
      <section>
        <PanelHeading title={!loaded ? 'Waiting' : waiting === 0 ? 'All caught up' : `${waiting} waiting${canDecide ? ' on you' : ''}`} />
        {loaded && waiting === 0 && <Empty>{canSeeApplications ? 'No pending applications and no new feedback.' : 'No new feedback.'}</Empty>}
        <ul>
          {pending?.slice(0, 5).map((a) => (
            <QueueItem key={`a${a.id}`} onClick={() => go('applications')} kind="Visiting application" title={`${a.fname} ${a.lname}`} detail={`${a.rating} from ${a.facility}`} when={timeAgo(a.created_at)} />
          ))}
          {newFeedback?.slice(0, 5).map((f) => (
            <QueueItem key={`f${f.id}`} onClick={() => go('feedback')} kind="Feedback" title={f.controller_cid ? `Controller ${f.controller_cid}` : f.position ? `Controller on ${f.position}` : 'General feedback'} detail={`Rated ${f.rating.toLowerCase()} by ${f.pilot_name}`} when={timeAgo(f.created_at)} />
          ))}
        </ul>
      </section>

      <section className="mt-14 grid grid-cols-3 border-y border-white/15 divide-x divide-white/15" aria-label="Facility numbers">
        {[['Home controllers', stats?.homeMembers], ['Visitors', stats?.visitingMembers], ['Staff', stats?.staffCount]].map(([label, value]) => (
          <div key={label} className="py-6 px-3 sm:px-6 first:pl-0">
            <div className="display text-[clamp(34px,5vw,56px)]">{value ?? '-'}</div>
            <div className="mt-2 text-[13px] sm:text-[14px] text-muted2 leading-snug">{label}</div>
          </div>
        ))}
      </section>

      {canSeeApplications && <section className="mt-14">
        <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-white/20">
          <h2 className="display text-[28px]">Recent decisions</h2>
          <button type="button" onClick={() => go('applications', 'archive')} className="whitespace-nowrap font-bold text-[14px] underline underline-offset-[6px] decoration-white/30 hover:decoration-gold">Open the archive</button>
        </div>
        {archive?.length === 0 && <Empty>No applications have been decided yet.</Empty>}
        <ul>
          {archive?.slice(0, 4).map((a) => (
            <li key={a.id} className="py-3.5 border-b border-white/10 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_110px_minmax(0,.8fr)_110px] gap-x-5 gap-y-1 items-baseline text-[14.5px]">
              <span className="font-bold truncate">{a.fname} {a.lname}</span>
              <Outcome status={a.status} />
              <span className="text-muted2 truncate">{a.decided_by_name || 'Not recorded'}</span>
              <span className="text-muted2 text-right">{a.decided_at ? formatDate(a.decided_at) : 'No date'}</span>
            </li>
          ))}
        </ul>
      </section>}
    </>
  )
}

function QueueItem({ kind, title, detail, when, onClick }) {
  return (
    <li className="border-b border-white/10">
      <button type="button" onClick={onClick} className="group w-full text-left py-4 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[180px_minmax(0,1fr)_auto] gap-x-5 gap-y-1 items-baseline hover:bg-white/[0.03]">
        <span className="col-span-2 sm:col-span-1 text-[13.5px] text-muted2">{kind}</span>
        <span className="min-w-0">
          <span className="font-extrabold text-[16.5px] group-hover:text-gold">{title}</span>
          <span className="block sm:inline sm:ml-3 text-[14.5px] text-muted">{detail}</span>
        </span>
        <span className="text-[13.5px] text-muted2 whitespace-nowrap">{when}</span>
      </button>
    </li>
  )
}

export default StaffDashboard
