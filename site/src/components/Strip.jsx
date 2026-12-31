import { Link } from 'react-router-dom'
import { CERTIFICATIONS } from '../utils/certifications'
import { roleName } from '../utils/roles'
import { toneForRole } from '../utils/tones'

// One controller, drawn like a flight progress strip: a printed paper slip with ruled boxes,
// held in a coloured plastic holder. The holder colour is their role.
const PAPER = 'bg-[#E9ECF4] text-navy'
const PAPER_INACTIVE = 'bg-[#99A4C1] text-navy'
const RULE = 'border-[#060D22]/25'

export function Tick() {
  return (
    <svg viewBox="0 0 16 16" className="w-[18px] h-[18px]" fill="none" aria-hidden="true">
      <path d="M2.5 8.5L6.5 12.5L13.5 3.5" stroke="currentColor" strokeWidth="2.6" />
    </svg>
  )
}

export function Strip({ member: m, online, to, editing, saving, onToggle }) {
  const inactive = m.status === 'inactive'
  const name = `${m.fname} ${m.lname}`
  const anyCert = m.endorsements.length > 0

  return (
    <li className={`relative flex rounded-[2px] overflow-hidden ${inactive ? PAPER_INACTIVE : PAPER} ${to ? 'group' : ''}`}>
      <span className={`flex-none w-3 ${toneForRole(m.role).band}`} aria-hidden="true" />
      <div className="flex-1 min-w-0 md:flex">
        <div className="flex-1 min-w-0 grid grid-cols-[58px_minmax(0,1fr)_58px] md:grid-cols-[74px_minmax(0,1.3fr)_74px_minmax(0,1fr)] min-h-[60px]">
          <span className={`grid place-items-center border-r ${RULE} display text-[26px] md:text-[30px]`}>{m.initials}</span>
          <span className="min-w-0 flex flex-col justify-center px-3.5 md:px-4 py-2">
            <span className="font-extrabold text-[16px] md:text-[17px] leading-tight break-words">
              {to
                ? <Link to={to} className="group-hover:underline underline-offset-4 decoration-2 focus-visible:outline-none after:absolute after:inset-0 focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[3px] focus-visible:after:outline-navy">{name}</Link>
                : name}
            </span>
            <span className="mt-0.5 font-mono text-[12.5px] text-navy/75">
              {m.cid}
              {inactive && <span className="ml-2.5 font-medium text-navy">Inactive</span>}
            </span>
            {(m.role || online) && <span className="md:hidden mt-1 text-[13.5px] font-semibold"><RoleAndOnline member={m} online={online} /></span>}
          </span>
          <span className={`grid place-items-center border-l ${RULE} display text-[24px] md:text-[26px]`}>{m.rating}</span>
          <span className={`hidden md:flex items-center border-l ${RULE} px-4 text-[14.5px] font-semibold leading-snug`}><RoleAndOnline member={m} online={online} /></span>
        </div>

        {/* Certification boxes. On phones they only take up room when there is something in them. */}
        <div className={`${anyCert || editing ? 'grid' : 'hidden'} md:grid grid-cols-3 md:w-[330px] md:flex-none border-t md:border-t-0 ${RULE}`}>
          {CERTIFICATIONS.map((position) => (
            <CertBox
              key={position}
              position={position}
              name={name}
              held={m.endorsements.includes(position)}
              editing={editing}
              saving={saving === `${m.cid}-${position}`}
              onToggle={() => onToggle(m, position)}
            />
          ))}
        </div>
      </div>
    </li>
  )
}

function RoleAndOnline({ member, online }) {
  return (
    <span className="min-w-0">
      {member.role && <span className="block">{roleName(member.role)}</span>}
      {online && (
        <span className="flex items-center gap-2">
          <span className="flex-none w-2.5 h-2.5 bg-teal outline outline-1 outline-navy/40" aria-hidden="true" />
          On {online.callsign} now
        </span>
      )}
    </span>
  )
}

function CertBox({ position, name, held, editing, saving, onToggle }) {
  const box = `min-h-[38px] flex items-center justify-center gap-2 md:border-l ${RULE} [&:not(:first-child)]:border-l`
  const label = <span className="md:sr-only text-[12.5px] font-bold">{position}</span>

  if (!editing) {
    return (
      <span className={`${box} ${held ? 'bg-teal' : 'text-navy/45'}`}>
        {held && <span className="hidden md:block"><Tick /></span>}
        {label}
        {!held && <span className="sr-only">not held</span>}
      </span>
    )
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={saving}
      aria-pressed={held}
      aria-label={`${position} for ${name}`}
      className={`relative z-10 ${box} ${held ? 'bg-teal hover:bg-red-300' : 'bg-white/70 hover:bg-teal/50'} ${saving ? 'opacity-50' : ''}`}
    >
      {held ? <Tick /> : <span className="w-[18px] h-[18px] border-2 border-navy/45" aria-hidden="true" />}
      <span className="md:hidden text-[12.5px] font-bold">{position}</span>
    </button>
  )
}
