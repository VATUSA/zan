// Photo slots for the home page (files are looked up in lib/photos.js). If a slot has no photo yet it renders a range-ring graphic instead,
// so the page always looks intentional.
import { photoUrl } from '../lib/photos'

function RangeRings() {
  const rings = [90, 190, 300, 420, 550, 690]
  const spokes = Array.from({ length: 24 }, (_, i) => i * 15)
  return (
    <svg
      className="absolute inset-0 w-full h-full"
      viewBox="0 0 1600 800"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="rr-glow" cx="78%" cy="52%" r="60%">
          <stop offset="0%" stopColor="#16306B" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#060D22" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="800" fill="url(#rr-glow)" />
      <g transform="translate(1250 410)" fill="none" stroke="#B9BCCB" strokeOpacity="0.16" strokeWidth="1">
        {rings.map((r) => (
          <circle key={r} r={r} />
        ))}
        {spokes.map((a) => (
          <line key={a} x1="0" y1="-90" x2="0" y2="-690" transform={`rotate(${a})`} strokeOpacity={a % 90 === 0 ? 0.3 : 0.12} />
        ))}
        <circle r="190" stroke="#FFB612" strokeOpacity="0.35" strokeDasharray="2 8" />
      </g>
    </svg>
  )
}

// `name` picks the file. Children render on top of the photo.
// treatment 'mono' tints it navy (busy or bright photos); 'color' keeps the photo's own colour.
function Photo({ name, treatment = 'mono', pos = '50% 50%', className = '', children, ...rest }) {
  const url = photoUrl(name)
  return (
    <div className={`relative overflow-hidden bg-navy ${className}`} {...rest}>
      {url ? (
        <>
          <img
            src={url}
            alt=""
            loading="lazy"
            decoding="async"
            style={{ objectPosition: pos }}
            className={`absolute inset-0 w-full h-full object-cover ${
              treatment === 'color' ? 'opacity-100' : 'grayscale contrast-110 opacity-70 mix-blend-luminosity'
            }`}
          />
          <div className={`absolute inset-0 bg-gradient-to-t ${treatment === 'color' ? 'from-navy/90 via-navy/10 to-transparent' : 'from-navy via-navy/45 to-navy/20'}`} />
          <div className={`absolute inset-0 bg-gradient-to-r ${treatment === 'color' ? 'from-navy/80 via-navy/20 to-transparent' : 'from-navy/85 via-navy/30 to-transparent'}`} />
        </>
      ) : (
        <RangeRings />
      )}
      <div className="relative">{children}</div>
    </div>
  )
}

export default Photo
