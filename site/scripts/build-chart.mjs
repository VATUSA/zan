// Generates src/lib/chartData.js: a flat, static enroute-chart of the ZAN airspace.
// Run with `node scripts/build-chart.mjs` after changing sectors, fields or tracks.
// Everything is projected here so the browser ships plain SVG path strings (no d3, no map data).
import { readFileSync, writeFileSync } from 'node:fs'
import { geoConicConformal, geoPath, geoInterpolate } from 'd3-geo'
import { feature, mesh } from 'topojson-client'

const land50 = JSON.parse(readFileSync('node_modules/world-atlas/land-50m.json'))
const countries50 = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json'))
const landAll = feature(land50, land50.objects.land)
// The conic blows up at the south pole, so drop Antarctica (anything reaching below 60S).
const landGeom = landAll.type === 'FeatureCollection' ? landAll.features[0].geometry : landAll.geometry
const land = {
  type: 'MultiPolygon',
  coordinates: landGeom.coordinates.filter((poly) => poly[0].every(([, lat]) => lat > -60)),
}
const borders = mesh(countries50, countries50.objects.countries, (a, b) => a !== b)

// ---- airspace definition (lon, lat) ------------------------------------------------
const SECTORS = [
  { id: 'arctic', code: 'ZAN-A', name: 'Arctic', anchor: [-154.5, 75.6],
    ring: [[-168, 71], [-141, 71], [-141, 89.9], [-168, 89.9]] },
  { id: 'domestic', code: 'ZAN-C', name: 'Center', anchor: [-154.5, 67.6],
    ring: [[-168, 71], [-141, 71], [-141, 60], [-137, 58.8], [-130.6, 54.6], [-134, 53.6], [-141, 56.5],
      [-150, 56.8], [-160, 53.6], [-170, 51.6], [-182, 50.6], [-190, 51.4], [-188, 53.6], [-176, 55.2],
      [-168, 58.6], [-166, 61], [-168.6, 65.6], [-168, 71]] },
  { id: 'oceanic', code: 'ZAN-O', name: 'Oceanic', anchor: [-174, 47.6],
    ring: [[-190, 51.4], [-182, 50.6], [-170, 51.6], [-160, 53.6], [-150, 56.8], [-141, 56.5], [-137, 54],
      [-140, 46], [-155, 43], [-172, 43], [-192, 45], [-190, 51.4]] },
]
const FIELDS = [
  { id: 'PANC', ll: [-149.996, 61.174], major: true, dx: 9, dy: 16 },
  { id: 'PAFA', ll: [-147.856, 64.815], major: true, dx: 9, dy: -7 },
  { id: 'PAJN', ll: [-134.576, 58.355], major: true, dx: 9, dy: 14 },
  { id: 'PABR', ll: [-156.766, 71.285], dx: 8, dy: -8 },
  { id: 'PAOM', ll: [-165.445, 64.512], dx: -8, dy: -7, end: true },
  { id: 'PADQ', ll: [-152.494, 57.75], dx: -8, dy: 15, end: true },
  { id: 'PADK', ll: [-176.646, 51.878], dx: 8, dy: -8 },
  { id: 'PAKT', ll: [-131.714, 55.356], dx: -8, dy: 15, end: true },
]
// Great circles between real city pairs, labelled as city pairs. They are not published
// airways, so they must not carry airway names like R220 or A590.
const TRACKS = [
  { label: 'ORD-PEK', a: [-87.9, 41.98], b: [116.58, 40.08], at: 0.62 },
  { label: 'JFK-HKG', a: [-73.78, 40.64], b: [113.91, 22.31], at: 0.5 },
  { label: 'HEL-SFO', a: [24.96, 60.32], b: [-122.38, 37.62], at: 0.62, inset: 90 },
  { label: 'NRT-SEA', a: [140.39, 35.76], b: [-122.31, 47.45], at: 0, inset: 95 },
  { label: 'ICN-ANC', a: [126.44, 37.46], b: [-149.996, 61.174], at: 0.62 },
]

// ---- projection ---------------------------------------------------------------------
const W = 1000
const PAD = 70
const proj = geoConicConformal().parallels([52, 68]).rotate([160, 0]).scale(1).translate([0, 0])

function densify(ring, step = 1) {
  const out = []
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[i + 1]
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / step))
    for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n])
  }
  out.push(ring[ring.length - 1])
  return out
}
// Longitudes in the ring list run past -180 (e.g. -190) so edges stay continuous; d3 wants -180..180.
const wrap = ([x, y]) => [((((x + 180) % 360) + 360) % 360) - 180, y]
const rings = SECTORS.map((s) => ({ ...s, pts: densify(s.ring).map(wrap) }))

// pass 1: bbox of the projected sector points at scale 1, then fit to the plate
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
rings.forEach((r) => r.pts.forEach((p) => {
  const q = proj(p)
  minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]); minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1])
}))
const k = (W - PAD * 2) / (maxX - minX)
const H = Math.round((maxY - minY) * k + PAD * 2)
proj.scale(k).translate([PAD - minX * k, PAD - minY * k])
proj.clipExtent([[0, 0], [W, H]])
const proj2 = geoConicConformal().parallels([52, 68]).rotate([160, 0]).scale(k).translate([PAD - minX * k, PAD - minY * k]) // unclipped, for points

const path = geoPath(proj).digits(1)
const r1 = (n) => Math.round(n * 10) / 10
const poly = (pts, close = true) =>
  pts.map((p, i) => { const q = proj2(p); return `${i ? 'L' : 'M'}${r1(q[0])} ${r1(q[1])}` }).join('') + (close ? 'Z' : '')
const inside = ([x, y], m = 0) => x >= m && x <= W - m && y >= m && y <= H - m

// ---- graticule --------------------------------------------------------------------------
const grat = {
  parallels: [40, 50, 60, 70, 80].map((lat) =>
    path({ type: 'LineString', coordinates: Array.from({ length: 181 }, (_, i) => [-180 + i * 2, lat]) })),
  meridians: Array.from({ length: 18 }, (_, k) => -180 + k * 20).map((lon) =>
    path({ type: 'LineString', coordinates: Array.from({ length: 121 }, (_, i) => [lon, 30 + i * 0.5]) })),
}

// ---- tracks ---------------------------------------------------------------------------
const tracks = TRACKS.map((t) => {
  const d = path({ type: 'LineString', coordinates: [t.a, t.b] })
  const interp = geoInterpolate(t.a, t.b)
  // label: pick the visible sample nearest the requested fraction, else the middle of the visible part
  const vis = Array.from({ length: 400 }, (_, i) => i / 399).map((f) => ({ f, p: proj2(interp(f)) })).filter((s) => inside(s.p, t.inset ?? 60))
  const pick = vis.length ? vis.reduce((best, s) => (Math.abs(s.f - t.at) < Math.abs(best.f - t.at) ? s : best)) : null
  return { label: t.label, d, lx: pick ? r1(pick.p[0]) : null, ly: pick ? r1(pick.p[1]) : null }
}).filter((t) => t.d)

const data = {
  w: W, h: H,
  land: path(land),
  borders: path(borders),
  graticule: grat,
  sectors: rings.map((r) => {
    const a = proj2(wrap(r.anchor))
    return { id: r.id, code: r.code, name: r.name, d: poly(r.pts), lx: r1(a[0]), ly: r1(a[1]) }
  }),
  fields: FIELDS.map((f) => { const q = proj2(f.ll); return { id: f.id, x: r1(q[0]), y: r1(q[1]), major: !!f.major, dx: f.dx * 1.9, dy: f.dy * 1.7, end: !!f.end } }),
  tracks,
  pole: (() => { const q = proj2([0, 90]); return { x: r1(q[0]), y: r1(q[1]) } })(),
  idl: path({ type: 'LineString', coordinates: Array.from({ length: 52 }, (_, i) => [180, 38 + i]) }),
}

if (JSON.stringify(data).includes('NaN')) throw new Error('Projection produced NaN: check for points past the pole')

writeFileSync('src/lib/chartData.js', `// GENERATED by scripts/build-chart.mjs. Do not edit by hand.\nexport default ${JSON.stringify(data)}\n`)
console.log('plate', W, 'x', H, '| bytes', JSON.stringify(data).length, '| tracks', tracks.map((t) => t.label).join(','))
