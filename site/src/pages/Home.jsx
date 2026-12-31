import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Weather from '../components/Weather'
import Photo from '../components/Photo'
import { photoUrl } from '../lib/photos'
import Reveal from '../components/Reveal'
import AirspaceChart from '../components/AirspaceChart'
import OnlinePanel from '../components/OnlinePanel'
import { useOnline } from '../hooks/useOnline'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../utils/api'
import { canApplyToVisit } from '../utils/roles'
import { DISCORD_INVITE } from '../lib/links'


// Sector strips under the headline. They drive the map: hover or tap one and the other
// sectors dim. `id` matches the sector ids in src/lib/chartData.js.
const SECTORS = [
  { id: 'arctic', code: 'ZAN-A', name: 'Arctic CTA', note: 'Polar 1 · 2 · 3 · 4, all the way to 90° N.', tone: 'bg-purple', text: 'text-purple' },
  { id: 'domestic', code: 'ZAN-C', name: 'Anchorage Center', note: 'Alaska, the Panhandle and the Aleutian chain.', tone: 'bg-gold', text: 'text-gold' },
  { id: 'oceanic', code: 'ZAN-O', name: 'Oceanic', note: 'Non-radar. NOPAC tracks, Asia to North America.', tone: 'bg-teal', text: 'text-teal' },
]

const STATS = [
  { value: '2.4M', unit: 'sq mi', label: 'The largest airspace in the country' },
  { value: '90°N', unit: '', label: 'The only airspace on the network that reaches the pole' },
  { value: '180°', unit: '', label: 'The date line runs through the middle of it' },
  { value: '20', unit: 'towers', label: 'One center to hand them all off' },
]

// One photo tile in the gallery: colour kept, slightly muted until hovered.
function Shot({ name, label, className = '', pos = '50% 50%' }) {
  return (
    <figure className={`group relative overflow-hidden bg-navy ${className}`}>
      <img
        src={photoUrl(name)}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover saturate-[.8] group-hover:saturate-100 transition duration-500 group-hover:scale-[1.02]"
        style={{ objectPosition: pos }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
      <figcaption className="absolute left-4 bottom-3 eyebrow text-ink/90">{label}</figcaption>
    </figure>
  )
}

// The skyline behind the hero. It fades into the page at the top and bottom, and is darker on the
// left where the headline sits. If the photo is ever missing the hero is just navy.
function HeroPhoto() {
  const url = photoUrl('hero')
  if (!url) return null
  return (
    <div className="hero-photo absolute inset-x-0 bottom-0" aria-hidden="true">
      <img src={url} alt="" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 hero-shade" />
    </div>
  )
}

function Home() {
  const { user } = useAuth()
  const [events, setEvents] = useState([])
  const [focus, setFocus] = useState(null)
  const { controllers, failed } = useOnline()
  const staffed = controllers?.map((c) => c.sector).filter(Boolean) ?? []
  const nextEvent = events[0] && { title: events[0].title, date: new Date(events[0].start_time * 1000).toISOString() }

  const canApply = canApplyToVisit(user)

  const index = [
    { to: '/roster', title: 'Roster', blurb: 'Home and visiting controllers' },
    { to: '/files', title: 'Files', blurb: 'SOPs, LOAs and training' },
    { to: '/events', title: 'Events', blurb: 'Sign up for a position' },
    ...(canApply ? [{ to: '/apply', title: 'Apply to visit', blurb: 'Open to S3 and above' }] : []),
  ]

  useEffect(() => {
    apiGet('/api/events')
      .then((data) => setEvents(data.slice(0, 4)))
      .catch(() => setEvents([]))
  }, [user])

  return (
    <div className="bg-navy text-ink font-mulish">
      <Navbar />

      {/* Hero: Anchorage under the Chugach, with the airspace drawn onto the sky above it */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="relative">
        <HeroPhoto />
        <div className="relative max-w-[1320px] mx-auto px-6 sm:px-10 pt-8 sm:pt-12 lg:pt-10 pb-44 sm:pb-56 lg:pb-40 grid lg:grid-cols-12 gap-x-8 gap-y-8 items-center lg:items-start">
          <div className="relative z-10 lg:col-span-6">
            <h1
              className="display rise text-[clamp(56px,13.5vw,132px)] lg:text-[clamp(68px,7.2vw,118px)]"
              style={{ animationDelay: '80ms' }}
            >
              From the pole to the <span className="text-gold">Pacific.</span>
            </h1>
            <p className="rise mt-5 max-w-[52ch] text-[17px] sm:text-lg text-muted leading-relaxed" style={{ animationDelay: '160ms' }}>
              Anchorage Center runs from 90° north to the open ocean south of the Aleutians. One facility works the
              polar routes, all of Alaska and the traffic crossing between Asia and North America.
            </p>
            <div className="rise mt-7 flex flex-wrap items-center gap-x-7 gap-y-4" style={{ animationDelay: '240ms' }}>
              <Link
                to="/apply"
                className="inline-flex items-center gap-3 px-7 py-4 bg-gold hover:bg-goldLight text-navy font-extrabold text-[15px] rounded-[3px]"
              >
                Control here tonight <span aria-hidden="true">→</span>
              </Link>
              <a href="#events" className="font-bold text-[15px] text-ink underline underline-offset-[6px] decoration-white/30 hover:decoration-gold">
                See what's on
              </a>
            </div>
            <div className="mt-7">
              <OnlinePanel controllers={controllers} failed={failed} nextEvent={nextEvent} onFocusSector={setFocus} />
            </div>
          </div>

          <div className="lg:col-span-6 w-full max-w-[540px] mx-auto lg:mr-0">
            <AirspaceChart focus={focus} staffed={staffed} className="chart-blend" />
          </div>
        </div>
        </div>

        {/* Sector strips, styled like flight progress strips */}
        <div className="relative max-w-[1320px] mx-auto px-6 sm:px-10 pb-8 lg:pb-12">
          <div className="border-t border-white/10 grid md:grid-cols-3 md:divide-x divide-white/10" role="list">
            {SECTORS.map((s) => {
              const active = focus === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  role="listitem"
                  onMouseEnter={() => setFocus(s.id)}
                  onMouseLeave={() => setFocus(null)}
                  onFocus={() => setFocus(s.id)}
                  onBlur={() => setFocus(null)}
                  onClick={() => setFocus(active ? null : s.id)}
                  aria-pressed={active}
                  className={`group relative text-left py-5 md:px-6 first:md:pl-0 last:md:pr-0 border-b border-white/10 md:border-b-0 transition-colors ${
                    active ? 'bg-white/[0.04]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <span className={`absolute left-0 top-0 h-full w-[3px] md:h-[3px] md:w-full ${s.tone}`} aria-hidden="true" />
                  <span className="block pl-5 md:pl-0 md:pt-2">
                    <span className={`eyebrow ${s.text}`}>{s.code}</span>
                    <span className="block mt-2 display text-[26px] tracking-normal">{s.name}</span>
                    <span className="block mt-2 text-[14.5px] text-muted2 leading-snug">{s.note}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-5 text-[13px] text-muted3">Sector outlines are approximate. Not for navigation.</p>
        </div>
      </section>

      {/* Numbers */}
      <section className="border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 grid grid-cols-2 lg:grid-cols-4">
          {STATS.map((s, i) => (
            <Reveal
              key={s.value}
              delay={i * 70}
              className={`py-9 lg:py-12 pr-5 ${i % 2 === 1 ? 'pl-5 border-l border-white/10' : ''} ${i >= 2 ? 'border-t border-white/10 lg:border-t-0' : ''} lg:pl-7 lg:border-l lg:border-white/10 first:lg:border-l-0 first:lg:pl-0`}
            >
              <div className="display text-[clamp(44px,6vw,88px)] text-ink">
                {s.value}
                {s.unit && <span className="ml-2 eyebrow !text-[11px] !tracking-[0.16em] text-gold align-top">{s.unit}</span>}
              </div>
              <p className="mt-3 max-w-[24ch] text-[14px] text-muted2 leading-snug">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Index of the site */}
      <section className="border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-14 sm:py-20">
          <p className="eyebrow text-muted3">Index</p>
          <ul className="mt-6 border-t border-white/15">
            {index.map((item, i) => (
              <li key={item.to} className="border-b border-white/15">
                <Link
                  to={item.to}
                  className="group flex items-baseline gap-4 sm:gap-8 py-5 sm:py-7 transition-colors hover:bg-gold hover:text-navy -mx-6 px-6 sm:-mx-10 sm:px-10"
                >
                  <span className="eyebrow w-8 text-muted3 group-hover:text-navy/70">{String(i + 1).padStart(2, '0')}</span>
                  <span className="display text-[clamp(38px,7vw,84px)] flex-1">{item.title}</span>
                  <span className="hidden sm:block text-[15px] font-semibold text-muted2 group-hover:text-navy/80">{item.blurb}</span>
                  <span aria-hidden="true" className="text-2xl sm:text-3xl transition-transform group-hover:translate-x-1">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Events as a departure board */}
      <section id="events" className="border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-14 sm:py-20">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <h2 className="display text-[clamp(40px,6vw,80px)]">Next up</h2>
            <Link to="/events" className="eyebrow text-gold hover:text-goldLight pb-2">All events →</Link>
          </div>

          <div className="mt-8 border-t border-white/15">
            <div className="hidden md:grid grid-cols-[120px_130px_1fr_auto] gap-6 py-3 eyebrow text-muted3 border-b border-white/10">
              <span>Date</span>
              <span>Time (UTC)</span>
              <span>Event</span>
              <span className="w-[88px]" />
            </div>

            {events.length === 0 && (
              <p className="eyebrow text-muted3 py-8 border-b border-white/10">No departures scheduled. Check back soon.</p>
            )}

            {events.map((event) => {
              const start = new Date(event.start_time * 1000)
              const month = start.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
              const day = start.toLocaleDateString('en-US', { day: '2-digit', timeZone: 'UTC' })
              const weekday = start.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
              const time = start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).replace(':', '')
              return (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="group grid grid-cols-[auto_1fr] md:grid-cols-[120px_130px_1fr_auto] gap-x-6 gap-y-1 items-center py-6 border-b border-white/10 hover:bg-white/[0.03] transition-colors"
                >
                  <span className="display text-[34px] md:text-[44px] text-gold leading-none">
                    {day}
                    <span className="ml-2 eyebrow !text-[11px] text-muted">{month}</span>
                  </span>
                  <span className="eyebrow text-teal md:order-none order-3 col-start-1 col-span-2 md:col-span-1 md:col-start-auto">{weekday} · {time}z</span>
                  <span className="min-w-0 col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
                    <span className="block font-extrabold text-[19px] md:text-[22px] tracking-tight group-hover:text-gold transition-colors">{event.title}</span>
                    <span className="block mt-1 text-[14.5px] text-muted2 line-clamp-1">{event.body}</span>
                  </span>
                  <span className="hidden md:flex items-center justify-end gap-4 w-[88px]">
                    {event.banner_image_url && (
                      <img src={event.banner_image_url} alt="" className="w-14 h-10 object-cover grayscale group-hover:grayscale-0 transition" />
                    )}
                    <span aria-hidden="true" className="text-xl transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Real Alaska: photos live in src/assets/photos (see the README there) */}
      {['glacier', 'lake', 'aurora-person', 'bear'].every((n) => photoUrl(n)) && (
        <section className="border-b border-white/10">
          <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-14 sm:py-20">
            <div className="flex items-end justify-between gap-x-8 gap-y-3 flex-wrap">
              <h2 className="display text-[clamp(40px,6vw,80px)] max-w-[14ch]">What you're flying over</h2>
              <p className="max-w-[34ch] text-[15px] text-muted2 leading-snug pb-2">
                The airspace is a lot of nothing in the best possible way. Mountains, ice, water and very few runways.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-2 lg:grid-cols-12 gap-3">
              <Shot name="aurora-person" label="Aurora" className="col-span-2 lg:col-span-5 lg:row-span-2 aspect-[4/5] lg:aspect-auto lg:min-h-[640px]" pos="50% 40%" />
              <Shot name="glacier" label="Glacier" className="col-span-2 lg:col-span-7 aspect-[16/9] lg:aspect-auto lg:h-[320px]" />
              <Shot name="lake" label="Autumn" className="col-span-1 lg:col-span-4 aspect-[4/5] lg:aspect-auto lg:h-[308px]" pos="40% 50%" />
              <Shot name="bear" label="Locals" className="col-span-1 lg:col-span-3 aspect-[4/5] lg:aspect-auto lg:h-[308px]" pos="50% 30%" />
            </div>
            <p className="eyebrow text-muted3 mt-4">Photography: Unsplash contributors</p>
          </div>
        </section>
      )}

      {/* Division-wide notice */}
      <section className="border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-14 sm:py-20 grid lg:grid-cols-12 gap-x-10 gap-y-8">
          <div className="lg:col-span-3">
            <p className="eyebrow text-gold">Division notice</p>
            <p className="eyebrow text-muted3 mt-2">From VATUSA2</p>
          </div>
          <div className="lg:col-span-9">
            <h2 className="display text-[clamp(34px,5vw,68px)] max-w-[20ch]">
              Any S3 controller in the division can fly and control here. Starting now.
            </h2>
            <p className="max-w-[58ch] mt-6 text-muted leading-relaxed text-[17px]">
              VATUSA2 has granted every home controller rated S3 or above inherent visiting privileges at Anchorage.
              No activity requirement, no visiting roster, unless you're going for a Tier 2 endorsement.
            </p>

            <dl className="mt-8 grid grid-cols-1 sm:grid-cols-3 border-t border-white/15">
              {[
                ['S3+', 'Any home controller, division-wide', 'text-gold'],
                ['2 hrs', 'Minimum, every 6 months', 'text-teal'],
                ['No roster', 'Unless going for Tier 2', 'text-purple'],
              ].map(([k, v, c], i) => (
                <div key={k} className={`py-5 sm:pr-6 ${i > 0 ? 'sm:pl-6 sm:border-l border-white/10 border-t sm:border-t-0' : ''}`}>
                  <dt className={`display text-[32px] ${c}`}>{k}</dt>
                  <dd className="mt-2 text-[14px] text-muted2">{v}</dd>
                </div>
              ))}
            </dl>

            <Link
              to="/apply"
              className="mt-4 inline-flex items-center gap-3 px-7 py-4 bg-gold hover:bg-goldLight text-navy font-extrabold text-[15px] rounded-[3px]"
            >
              Get started at ZAN <span aria-hidden="true">→</span>
            </Link>

            <details className="mt-10 group max-w-[70ch]">
              <summary className="cursor-pointer list-none eyebrow text-muted hover:text-gold flex items-center gap-3">
                <span className="transition-transform group-open:rotate-90" aria-hidden="true">▸</span>
                Read the full letter
              </summary>
                <div className="mt-5 pl-6 border-l border-white/20 text-muted leading-relaxed space-y-4 text-sm">
                  <p>
                    We are proud to offer both our pilot and controller members memorable experiences
                    across our 22 subdivisions. Each subdivision has its own culture, unique qualities,
                    and challenges. In this letter, we are announcing a new opportunity for all our
                    controlling members in the division who meet the applicable requirements.
                  </p>
                  <p>
                    Anchorage ARTCC is home to the beautiful Alaskan wilderness, unforgiving terrain,
                    and unique airports. With plenty of challenging IFR and VFR procedures throughout
                    the massive airspace, pilots and controllers will never be bored and never run out
                    of new experiences to seek! While this facility has historically not been a popular
                    one for controllers and staff to select as their home controlling facility, it would
                    be a shame to let such a fantastic subdivision remain underutilized.
                  </p>
                  <p>
                    That is why, effective today, any VATUSA home controller rated S3 or above shall be
                    granted inherent visiting controller privileges in the Anchorage subdivision with no
                    activity requirement. To exercise these privileges, you must be in good standing and
                    fully active on a VATUSA subdivision's home roster. You will not need to be listed on
                    the ZAN visiting roster, unless you are seeking a Tier 2 endorsement. These details
                    can be found in Section 2 of the ZAN ARTCC Administrative Manual.
                  </p>
                  <p>
                    We hope that many of you will take advantage of this amazing opportunity to spread
                    your wings and try something new on the network. This is a unique opportunity for our
                    controllers to get together as an entire division and interact outside of the typical
                    subdivision boundaries. Our pilots love it when we staff ZAN facilities and would
                    certainly appreciate more controllers logging on and enjoying a fun session together!
                  </p>
                  <p>
                    We will also seek to host events in ZAN in the future, allowing our members to get
                    together and display the cumulative power of the division! If you have any questions,
                    please feel free to reach out to Brandon Wening, VATUSA2, via{' '}
                    <a href="mailto:vatusa2@vatusa.net" className="text-gold underline underline-offset-4">
                      vatusa2@vatusa.net
                    </a>
                    . See you on the scopes!
                  </p>
                </div>
            </details>
          </div>
        </div>
      </section>

      {/* Weather */}
      <Weather />

      {/* Quote band: a photo slot (src/assets/photos/quote.jpg) */}
      <Photo name="quote" treatment="color" className="border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-24 sm:py-36 lg:py-44">
          <Reveal>
            <p className="eyebrow text-gold">180° W / 180° E</p>
            <p className="display mt-6 text-[clamp(44px,8.6vw,132px)] max-w-[13ch]">
              The only center that can hand you off <span className="text-gold">into tomorrow.</span>
            </p>
            <p className="mt-8 text-[17px] text-muted max-w-[40ch]">Cross 180° westbound and you lose a day.</p>
          </Reveal>
        </div>
      </Photo>

      {/* Join: a photo band (src/assets/photos/join.jpg), then the two ways in on solid navy */}
      <Photo name="join" id="join" pos="78% 12%" className="border-t border-white/10">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 pt-52 sm:pt-72 lg:pt-[22rem] pb-8 sm:pb-10">
          <h2 className="display text-[clamp(44px,7vw,104px)]">Two ways in</h2>
        </div>
      </Photo>

      <section className="border-t border-white/10">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 grid md:grid-cols-2">
          <div className="py-10 sm:py-14 md:pr-12 border-b md:border-b-0 border-white/15">
            <h3 className="display text-[clamp(44px,6vw,84px)] text-ink">Fly it</h3>
            <p className="mt-4 max-w-[44ch] text-muted leading-relaxed text-[17px]">
              Half our airspace is non-radar, so you will make position reports and mean it. Charts, routes and the NOPAC tracks are all here.
            </p>
            <Link to="/files" className="mt-7 inline-flex items-center gap-3 px-7 py-4 bg-gold hover:bg-goldLight text-navy font-extrabold text-[15px] rounded-[3px]">
              Pilot resources <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="py-10 sm:py-14 md:pl-12 md:border-l border-white/15">
            <h3 className="display text-[clamp(44px,6vw,84px)] text-ink">Control it</h3>
            <p className="mt-4 max-w-[44ch] text-muted leading-relaxed text-[17px]">
              Train here and you learn oceanic procedure, non-radar separation and terrain, the things most facilities never touch. Visiting controllers welcome from S3.
            </p>
            <Link to="/apply" className="mt-7 inline-flex items-center gap-3 px-7 py-4 border border-white/40 hover:border-gold hover:text-gold text-ink font-extrabold text-[15px] rounded-[3px]">
              Apply to ZAN <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-10">
            <div>
              <p className="eyebrow text-muted2">Community</p>
              <p className="display mt-2 text-[clamp(30px,4vw,48px)] text-ink">Questions? The Discord is where we are.</p>
            </div>
            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:ml-auto inline-flex items-center gap-3 px-7 py-4 border border-white/40 hover:border-gold hover:text-gold text-ink font-extrabold text-[15px] rounded-[3px] whitespace-nowrap self-start sm:self-auto"
            >
              Join the Discord <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default Home
