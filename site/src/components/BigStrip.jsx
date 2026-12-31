import { toneForRole } from '../utils/tones'

const RULE = 'border-navy/25'

// A roster strip enlarged to head a page. Leave `initials` out for someone who isn't on the
// roster and that box goes away.
export function BigStrip({ name, cid, initials, rating, role, facts, inactive, online }) {
  return (
    <header className={`mt-4 flex rounded-[3px] overflow-hidden text-navy ${inactive ? 'bg-[#99A4C1]' : 'bg-[#E9ECF4]'}`}>
      <span className={`flex-none w-4 sm:w-6 ${toneForRole(role).band}`} aria-hidden="true" />
      <div className={`flex-1 min-w-0 grid ${initials == null ? 'md:grid-cols-[minmax(0,1fr)_180px]' : 'grid-cols-2 md:grid-cols-[180px_minmax(0,1fr)_180px]'}`}>
        {initials != null && (
          <Box label="Initials" className="order-2 md:order-1 md:border-r">{initials}</Box>
        )}
        <div className={`order-1 md:order-2 min-w-0 px-5 sm:px-8 py-7 sm:py-9 ${initials == null ? '' : 'col-span-2 md:col-span-1'}`}>
          <h1 className="display text-[clamp(44px,7.4vw,104px)] break-words">{name}</h1>
          <p className="mt-4 text-[16px] sm:text-[17px] font-semibold leading-relaxed">
            {facts.join(', ')}
            <span className="block font-mono font-medium text-[15px] text-navy/75">CID {cid}</span>
          </p>
          {(inactive || online) && (
            <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15.5px] font-extrabold">
              {inactive && <span className="px-2.5 py-1 bg-navy text-ink">Inactive</span>}
              {online && (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 bg-teal outline outline-1 outline-navy/40" aria-hidden="true" />
                  On {online.callsign} now, {online.frequency}
                </span>
              )}
            </p>
          )}
        </div>
        <Box label="Rating" className={`order-3 md:border-l ${initials == null ? '' : 'border-l'}`}>{rating}</Box>
      </div>
    </header>
  )
}

function Box({ label, className, children }) {
  return (
    <div className={`flex flex-col justify-center items-center py-5 border-t md:border-t-0 ${RULE} ${className}`}>
      {/* The space keeps the box its full height while the initials are still loading */}
      <span className="display text-[64px] md:text-[96px]">{children || '\u00a0'}</span>
      <span className="mt-1 text-[14px] font-semibold text-navy/75">{label}</span>
    </div>
  )
}
