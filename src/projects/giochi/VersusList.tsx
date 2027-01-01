import { MUTED } from '../../components/text'
import type { Versus } from './stats'

const oneDecimal = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })

/** Won against expected, one row each: "+4,5". */
export function VersusList({ rows }: { rows: readonly Versus[] }) {
  return (
    <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
      {rows.map((r) => {
        const diff = Math.round((r.won - r.expected) * 10) / 10
        return (
          <li key={r.name} className="flex min-h-11 items-center justify-between gap-3 py-1 text-sm">
            <span className="min-w-0">
              {r.name}
              <span className={`block ${MUTED}`}>
                {r.won} vinte su {r.plays}, attese {oneDecimal(r.expected)}
                {r.luck && ', forse è solo caso'}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {diff > 0 ? '+' : diff < 0 ? '−' : ''}
              {oneDecimal(Math.abs(diff))}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
