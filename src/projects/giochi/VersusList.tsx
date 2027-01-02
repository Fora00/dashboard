import { Link } from 'react-router-dom'
import { MUTED } from '../../components/text'
import type { Versus } from './stats'
import { decimal } from './text'

/** Won against expected, one row each: "+4,5". `link` makes each name open its page. */
export function VersusList({ rows, link }: { rows: readonly Versus[]; link?: (name: string) => string }) {
  return (
    <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
      {rows.map((r) => {
        const diff = Math.round((r.won - r.expected) * 10) / 10
        const text = (
          <>
            <span className="min-w-0">
              {r.name}
              <span className={`block ${MUTED}`}>
                {r.won} vinte su {r.plays}, attese {decimal(r.expected)}
                {r.luck && ', forse è solo caso'}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {diff > 0 ? '+' : diff < 0 ? '−' : ''}
              {decimal(Math.abs(diff))}
            </span>
          </>
        )
        const row = 'flex min-h-11 items-center justify-between gap-3 py-1 text-sm'
        return (
          <li key={r.name} className={link ? '' : row}>
            {link ? (
              <Link to={link(r.name)} className={row}>
                {text}
              </Link>
            ) : (
              text
            )}
          </li>
        )
      })}
    </ul>
  )
}
