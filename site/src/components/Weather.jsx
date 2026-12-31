import { useState, useEffect } from 'react'
import { API_URL } from '../config'

const CAT_STYLES = {
  VFR: 'border-teal/50 text-teal',
  MVFR: 'border-blue-400/50 text-blue-300',
  IFR: 'border-red-400/50 text-red-300',
  LIFR: 'border-purple/50 text-purple',
}

function formatWind(m) {
  if (m.wspd == null) return '—'
  if (m.wspd === 0) return 'Calm'
  const dir = m.wdir === 'VRB' ? 'VRB' : `${String(m.wdir).padStart(3, '0')}°`
  return `${dir} at ${m.wspd}${m.wgst ? `G${m.wgst}` : ''} kt`
}

// Ceiling = lowest broken or overcast layer
function formatCeiling(clouds) {
  const layer = [...(clouds || [])]
    .sort((a, b) => a.base - b.base)
    .find((c) => c.cover === 'BKN' || c.cover === 'OVC' || c.cover === 'OVX')
  return layer ? `${layer.cover} ${layer.base.toLocaleString()} ft` : 'No ceiling'
}

function formatAge(obsTime) {
  const mins = Math.max(0, Math.round((Date.now() / 1000 - obsTime) / 60))
  if (mins < 60) return `Observed ${mins} min ago`
  return `Observed ${Math.floor(mins / 60)} h ago`
}

function Weather() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const load = () =>
      fetch(`${API_URL}/api/weather`)
        .then((res) => {
          if (!res.ok) throw new Error('bad response')
          return res.json()
        })
        .then((data) => {
          setReports(data)
          setError(false)
        })
        .catch(() => setError(true))
        .finally(() => setLoading(false))

    load()
    const timer = setInterval(load, 5 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="border-b border-white/10">
      <div className="max-w-[1320px] mx-auto px-6 sm:px-10 py-14 sm:py-20">
        <div className="flex items-end justify-between gap-x-6 gap-y-2 flex-wrap">
          <h2 className="display text-[clamp(40px,6vw,80px)]">Weather</h2>
          <span className="eyebrow text-muted3 pb-2">Live METARs · NOAA Aviation Weather Center</span>
        </div>

        {loading && <p className="eyebrow text-muted3 mt-8">Loading…</p>}

        {!loading && reports.length === 0 && (
          <p className="eyebrow text-muted3 mt-8">
            {error ? 'Weather is unavailable right now.' : 'No recent reports available.'}
          </p>
        )}

        <div className="mt-8 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 sm:divide-x divide-white/10">
          {reports.map((m, i) => (
            <div key={m.icaoId} className={`py-6 sm:px-6 ${i % 2 === 0 ? 'sm:pl-0' : ''} lg:pl-6 lg:first:pl-0 border-b border-white/10`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="display text-[44px]">{m.icaoId}</div>
                  <div className="eyebrow !tracking-[0.1em] text-muted3 mt-1">{m.name.replace(/, AK, US$/, '')}</div>
                </div>
                {m.fltCat && (
                  <span className={`eyebrow !tracking-[0.1em] px-2 py-1 border ${CAT_STYLES[m.fltCat] || 'border-white/20 text-muted2'}`}>
                    {m.fltCat}
                  </span>
                )}
              </div>

              <div className="mt-5 space-y-2 text-[14px] font-mono">
                <Row label="Wind" value={formatWind(m)} />
                <Row label="Vis" value={m.visib != null ? `${m.visib} SM` : '—'} />
                <Row label="Ceiling" value={formatCeiling(m.clouds)} />
              </div>

              {m.wxString && <div className="mt-3 eyebrow text-gold">{m.wxString}</div>}

              <details className="mt-4">
                <summary className="cursor-pointer list-none eyebrow !tracking-[0.12em] text-muted2 hover:text-ink">
                  Raw METAR
                </summary>
                <p className="mt-2 font-mono text-[11px] leading-relaxed text-muted3 break-words">{m.rawOb}</p>
              </details>

              <div className="mt-3 font-mono text-[11px] text-muted3">{formatAge(m.obsTime)}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="text-muted3">{label}</span>
      <span className="flex-1 border-b border-dotted border-white/15 translate-y-[-3px]" aria-hidden="true" />
      <span className="text-ink text-right">{value}</span>
    </div>
  )
}

export default Weather