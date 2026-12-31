import chart from '../lib/chartData'

// A flat, enroute-chart style map of the ZAN airspace. Everything is projected ahead of time by
// scripts/build-chart.mjs, so this is plain SVG: no map library reaches the browser.
//
// Text sizes live in src/index.css (.chart-*) because an SVG scales its text down with it, and
// phones need larger sizes and fewer labels than a desktop does.
const TONE = { arctic: '#B48CE8', domestic: '#FFB612', oceanic: '#3FD9A8' }

// `focus` dims every other sector. `staffed` lists sectors with a controller online right now.
function AirspaceChart({ focus = null, staffed = [], className = '' }) {
  const { w, h } = chart
  const domestic = chart.sectors.find((s) => s.id === 'domestic')

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={`chart block w-full h-auto ${className}`}
      role="img"
      aria-label="Map of the Anchorage ARTCC airspace: the Arctic sector up to the North Pole, Center over Alaska and the Aleutians, and Oceanic over the north Pacific."
    >
      <defs>
        {chart.sectors.map((s) => (
          <clipPath key={s.id} id={`chart-${s.id}`}><path d={s.d} /></clipPath>
        ))}
      </defs>

      <g fill="none" stroke="#fff" strokeOpacity=".08">
        {[...chart.graticule.parallels, ...chart.graticule.meridians].map((d, i) => <path key={i} d={d} />)}
      </g>

      {/* Land everywhere, then again brighter inside the domestic sector so Alaska reads first */}
      <path d={chart.land} fill="#0A1430" fillOpacity=".5" stroke="#B9C8EE" strokeOpacity=".45" />
      <path d={chart.land} fill="#34497F" stroke="#C9D6F5" strokeOpacity=".8" clipPath={`url(#chart-${domestic.id})`} />
      <path d={chart.borders} fill="none" stroke="#8FA6D8" strokeOpacity=".4" strokeDasharray="5 3 1 3" />
      <path d={chart.idl} fill="none" stroke="#FFB612" strokeOpacity=".5" strokeDasharray="2 6" />

      <g fill="none" stroke="#C9D6F5" strokeOpacity=".4" strokeWidth="1.2" strokeDasharray="7 7">
        {chart.tracks.map((t) => <path key={t.label} d={t.d} className="chart-flow" />)}
      </g>
      {chart.tracks.map((t) => t.lx != null && (
        <text key={t.label} x={t.lx} y={t.ly - 10} textAnchor="middle" className="chart-t chart-minor" fill="#9FB0DA">{t.label}</text>
      ))}

      {/* Each boundary is a hard line plus a soft band just inside it, the way printed charts do it */}
      {chart.sectors.map((s) => (
        <g key={s.id} data-sector={s.id} style={{ opacity: focus && focus !== s.id ? 0.2 : 1, transition: 'opacity .3s ease' }}>
          <path d={s.d} fill={TONE[s.id]} fillOpacity={focus === s.id ? 0.24 : staffed.includes(s.id) ? 0.13 : 0.05} style={{ transition: 'fill-opacity .3s ease' }} />
          <path d={s.d} fill="none" stroke={TONE[s.id]} strokeOpacity=".2" strokeWidth="26" clipPath={`url(#chart-${s.id})`} />
          <path d={s.d} fill="none" stroke={TONE[s.id]} strokeWidth="2.6" strokeLinejoin="round" />
          <text x={s.lx} y={s.ly} textAnchor="middle" className="chart-name" fill={TONE[s.id]}>{s.name}</text>
          {staffed.includes(s.id) && <text x={s.lx} y={s.ly + 32} textAnchor="middle" className="chart-t" fill="#F6F7FA">online</text>}
        </g>
      ))}

      <circle cx={chart.pole.x} cy={chart.pole.y} r="6" fill="#B48CE8" />
      <text x={chart.pole.x + 16} y={chart.pole.y + 7} className="chart-t" fill="#B48CE8">90°N</text>

      {chart.fields.map((f) => (
        <g key={f.id} className={f.major ? '' : 'chart-minor'}>
          {f.major
            ? <rect x={f.x - 8} y={f.y - 8} width="16" height="16" fill="#FFB612" stroke="#060D22" strokeWidth="2" />
            : <circle cx={f.x} cy={f.y} r="6" fill="#060D22" stroke="#F5F7FF" strokeWidth="2.4" />}
          <text x={f.x + f.dx} y={f.y + f.dy} textAnchor={f.end ? 'end' : 'start'} className="chart-t" fill="#F5F7FF">{f.id}</text>
        </g>
      ))}
    </svg>
  )
}

export default AirspaceChart
