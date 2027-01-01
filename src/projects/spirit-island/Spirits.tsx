import { Card } from '../../components/Card'
import { FOCUS_RING_INSET } from '../../components/focus'
import { MUTED } from '../../components/text'
import type { SpiritPlay } from '../../lib/db'
import { spiritRows, type Filter } from './history'
import { adversaryText } from './text'

/** Each spirit's games, whoever played it; a tap shows them. */
export function Spirits({ plays, onPick }: { plays: readonly SpiritPlay[]; onPick: (f: Partial<Filter>) => void }) {
  const { rows, never } = spiritRows(plays)
  return (
    <>
      {never.length > 0 && (
        <Card>
          <h2 className="font-semibold">Mai provati</h2>
          <p className="mt-1 text-sm">{never.join(', ')}</p>
        </Card>
      )}
      <Card className="overflow-hidden p-0!">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((r) => (
            <li key={r.name}>
              <button
                type="button"
                onClick={() => onPick({ spirit: r.name })}
                className={`flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-left ${FOCUS_RING_INSET}`}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{r.name}</span>
                  {r.hardest && (
                    <span className={`block ${MUTED}`}>Battuto al massimo: {adversaryText(r.hardest)}</span>
                  )}
                </span>
                <span className="shrink-0 text-right text-sm tabular-nums">
                  {r.won}/{r.plays}
                  <span className={`block ${MUTED}`}>vinte</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
