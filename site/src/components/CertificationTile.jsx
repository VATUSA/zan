import { Tick } from './Strip'

// One certification, filled in once it's held. Children go underneath, e.g. a button to change it.
export function CertificationTile({ position, held, children }) {
  return (
    <li className={`flex sm:flex-col items-center sm:items-start justify-between gap-4 p-5 rounded-[2px] ${held ? 'bg-teal text-navy' : 'bg-[#0D1838]'}`}>
      <div>
        <h3 className="font-extrabold text-[18px]">{position}</h3>
        <p className={`mt-1 flex items-center gap-2 text-[14.5px] font-semibold ${held ? '' : 'text-muted2'}`}>
          {held && <Tick />}
          {held ? 'Certified' : 'Not certified'}
        </p>
      </div>
      {children}
    </li>
  )
}
