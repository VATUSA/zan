import { FIELD } from './ui'

// A labelled text box that starts counting down once the limit is getting close.
export function TextArea({ id, label, hint, value, onChange, max, rows = 5 }) {
  const left = max - value.length
  return (
    <div>
      <label htmlFor={id} className="font-extrabold text-[17px]">{label}</label>
      {hint && <p id={`${id}-hint`} className="mt-1 text-[14.5px] text-muted2 leading-relaxed">{hint}</p>}
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={max}
        rows={rows}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`${FIELD} mt-3 block w-full leading-relaxed`}
      />
      {left <= 300 && <p role="status" className="mt-2 text-[14px] text-muted2">{left} characters left</p>}
    </div>
  )
}
