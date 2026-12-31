import { formatDate } from '../utils/dates'

const DECISIONS = {
  pending: { answer: 'Waiting', box: 'bg-gold' },
  approved: { answer: 'Accepted', box: 'bg-teal' },
  denied: { answer: 'Declined', box: 'bg-red-300' },
}

// Where a visiting application has got to, as a strip with one box for each step.
export function ApplicationStatus({ application }) {
  const decision = DECISIONS[application.status] ?? DECISIONS.pending
  const waiting = application.status === 'pending'

  return (
    <dl aria-label="Your application" className="flex flex-col sm:flex-row rounded-[3px] overflow-hidden bg-[#E9ECF4] text-navy divide-y sm:divide-y-0 sm:divide-x divide-navy/25">
      <Step label="Sent" answer={formatDate(application.created_at)} />
      <Step label="Staff review" answer={waiting ? 'In progress' : 'Done'} />
      <Step
        label={waiting || !application.decided_at ? 'Decision' : `Decision, ${formatDate(application.decided_at)}`}
        answer={decision.answer}
        className={decision.box}
      />
    </dl>
  )
}

function Step({ label, answer, className = '' }) {
  return (
    <div className={`flex-1 px-6 py-5 ${className}`}>
      <dt className="text-[14.5px] font-semibold">{label}</dt>
      <dd className="mt-1.5 display text-[clamp(26px,2.8vw,36px)]">{answer}</dd>
    </div>
  )
}
