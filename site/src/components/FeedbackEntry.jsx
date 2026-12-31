import { formatDate } from '../utils/dates'

// One piece of accepted feedback on a profile. Children follow the date.
export function FeedbackEntry({ feedback: f, children }) {
  return (
    <li className="py-5 border-b border-white/10 grid sm:grid-cols-[130px_minmax(0,1fr)] gap-x-8 gap-y-2">
      <span className="display text-[24px]">{f.rating}</span>
      <div className="min-w-0">
        {f.position && <p className="font-mono font-medium text-[13.5px] text-muted">{f.position}</p>}
        <p className="text-[15.5px] leading-relaxed whitespace-pre-line break-words">{f.comments || 'No comment left.'}</p>
        <p className="mt-2 text-[13.5px] text-muted2">{formatDate(f.created_at)}{children && '. '}{children}</p>
      </div>
    </li>
  )
}
