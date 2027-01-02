import { Link } from 'react-router-dom'
import { FOCUS_RING } from '../../components/focus'

export interface Bar {
  label: string
  /** What is written on the right. */
  text: string
  /** 0 to 100. */
  width: number
  /** Opens this page on a tap. */
  to?: string
}

function Row({ r }: { r: Bar }) {
  return (
    <>
      <span className="flex justify-between gap-3">
        <span>{r.label}</span>
        <span className="tabular-nums">{r.text}</span>
      </span>
      <span aria-hidden="true" className="mt-1 block h-2 rounded-full bg-slate-100 dark:bg-slate-800">
        <span className="block h-2 rounded-full bg-(--accent-border)" style={{ width: `${r.width}%` }} />
      </span>
    </>
  )
}

/** One labelled bar per row. */
export function Bars({ rows }: { rows: readonly Bar[] }) {
  return (
    <ul className="mt-3 space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          {r.to ? (
            <Link to={r.to} className={`-my-1 block rounded-lg py-2 ${FOCUS_RING}`}>
              <Row r={r} />
            </Link>
          ) : (
            <Row r={r} />
          )}
        </li>
      ))}
    </ul>
  )
}
