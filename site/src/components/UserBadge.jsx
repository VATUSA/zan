import { describeRole } from '../utils/roles'
import { toneForRole } from '../utils/tones'

// Account badges, laid out like an airport ID: who you are, your rating, and a colour band that
// tells you what you do at ZAN (colours are in utils/tones.js).
const toneFor = (user) => toneForRole(user.zanRole)

// Navbar version: rating, name and role in one rectangle.
function UserBadge({ user }) {
  const tone = toneFor(user)
  const role = describeRole(user)

  return (
    <span
      className="relative flex items-stretch rounded-[3px] overflow-hidden bg-[#0D1838] border border-white/20 text-left"
      aria-label={`Account: ${user.name}, ${user.rating ? `rating ${user.rating}, ` : ''}${role}`}
    >
      {user.rating && (
        <span className="grid place-items-center min-w-[50px] px-2.5 pb-[3px] border-r border-white/20 display text-[25px] text-ink">
          {user.rating}
        </span>
      )}
      <span className="flex flex-col justify-center pl-3 pr-9 pt-2 pb-[11px] leading-none">
        <span className="font-extrabold text-[14px] text-ink whitespace-nowrap max-w-[190px] truncate leading-tight">{user.name}</span>
        <span className={`mt-1 font-mono font-medium text-[10.5px] uppercase tracking-[0.1em] whitespace-nowrap ${tone.text}`}>{role}</span>
      </span>
      <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-2.5 text-muted2" viewBox="0 0 12 8" fill="none" aria-hidden="true">
        <path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <span className={`absolute inset-x-0 bottom-0 h-[3px] ${tone.band}`} aria-hidden="true" />
    </span>
  )
}

// Full card, for the profile page and the phone menu.
export function UserIdCard({ user }) {
  const tone = toneFor(user)

  return (
    <div className="w-full max-w-[400px] rounded-[4px] overflow-hidden bg-[#0D1838] border border-white/20 text-ink">
      <div className="flex items-center gap-2.5 px-4 py-2.5 border-b border-white/15">
        <img src="/ZAN-ARTCC-logo.png" alt="" className="w-6 h-6" />
        <span className="eyebrow text-muted">Anchorage ARTCC</span>
        <span className="ml-auto eyebrow text-muted2">ZAN</span>
      </div>
      <div className="flex items-stretch">
        <div className="flex-1 min-w-0 px-4 py-4">
          <div className="display text-[30px] break-words">{user.name}</div>
          <div className="mt-2.5 font-mono text-[12.5px] text-muted2">CID {user.cid}</div>
        </div>
        {user.rating && (
          <div className="flex-none w-[92px] flex flex-col items-center justify-center border-l border-white/15">
            <span className="display text-[40px]">{user.rating}</span>
            <span className="mt-1.5 eyebrow text-muted2 !text-[9.5px]">Rating</span>
          </div>
        )}
      </div>
      <div className={`flex items-center justify-between gap-3 px-4 py-2 text-navy ${tone.band}`}>
        <span className="display text-[21px]">{describeRole(user)}</span>
        {user.zanRole && <span className="font-mono font-medium text-[13px]">{user.zanRole}</span>}
      </div>
    </div>
  )
}

export default UserBadge
