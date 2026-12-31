// The API stores times as UTC in SQLite's format ("2026-12-30 21:05:00"), with no zone marker.
// Browsers would read that as local time, so mark it as UTC before parsing.
export function parseUtc(value) {
  if (!value) return null
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(' ', 'T')}Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value) {
  const date = parseUtc(value)
  return date ? date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown'
}

export function timeAgo(value) {
  const date = parseUtc(value)
  if (!date) return 'Unknown'
  const hours = Math.floor((Date.now() - date.getTime()) / 3600000)
  if (hours < 1) return 'just now'
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}
