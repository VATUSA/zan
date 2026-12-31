// Small shared pieces used across the redesigned pages.
export function Section({ title, children }) {
  return (
    <section>
      <h2 className="display text-[clamp(30px,3.6vw,42px)] pb-4 border-b border-white/20">{title}</h2>
      {children}
    </section>
  )
}

export function PanelHeading({ title, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-8 pb-5 border-b border-white/20">
      <h2 className="display text-[clamp(32px,4.4vw,48px)]">{title}</h2>
      {children && <div className="sm:ml-auto">{children}</div>}
    </div>
  )
}

// Two or three mutually exclusive choices, e.g. Pending / Archive.
export function Segments({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex border border-white/25 rounded-[3px] overflow-hidden divide-x divide-white/25">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 px-4 py-2.5 text-[14px] font-bold whitespace-nowrap ${
            value === o.value ? 'bg-ink text-navy' : 'text-muted hover:text-ink hover:bg-white/[0.06]'
          }`}
        >
          {o.label}
          {o.count != null && <span className="ml-2 font-mono font-medium text-[12px] opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Outcome({ status }) {
  const accepted = status === 'approved'
  return (
    <span className={`inline-flex items-center gap-2 font-bold text-[14px] ${accepted ? 'text-teal' : 'text-red-300'}`}>
      <span className={`w-2 h-2 ${accepted ? 'bg-teal' : 'bg-red-400'}`} aria-hidden="true" />
      {accepted ? 'Accepted' : 'Declined'}
    </span>
  )
}

export function Empty({ children }) {
  return <p className="py-10 text-muted2 text-[15px]">{children}</p>
}

export function Notice({ tone = 'error', children }) {
  const colour = tone === 'error' ? 'border-red-400 bg-red-500/10 text-red-200' : 'border-teal bg-teal/10 text-ink'
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`mt-5 border-l-[3px] px-4 py-3 text-[14.5px] leading-relaxed ${colour}`}>{children}</p>
}

// Shown to staff who can read a list but not act on it.
export function ReadOnly({ children }) {
  return <p className="pt-5 text-[14.5px] text-muted2">{children}</p>
}

export const FIELD = 'rounded-[3px] bg-white/[0.05] border border-white/25 px-3.5 py-2.5 text-[16px] text-ink focus:outline-none focus:border-gold'
export const BUTTON = 'inline-flex justify-center items-center px-5 py-2.5 rounded-[3px] font-extrabold text-[14px] disabled:opacity-50'
export const PRIMARY = `${BUTTON} bg-gold hover:bg-goldLight text-navy disabled:bg-white/10 disabled:text-muted2 disabled:opacity-100`
