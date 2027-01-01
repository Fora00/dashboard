import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { FOCUS_RING_INSET } from '../../components/focus'
import { MUTED } from '../../components/text'
import type { SpiritPlay } from '../../lib/db'
import { spiritRows } from './history'
import { adversaryText } from './text'

/** Each spirit's games, whoever played it; a tap opens its page. */
export function Spirits({ plays, onOpen }: { plays: readonly SpiritPlay[]; onOpen: (name: string) => void }) {
  const { rows, never } = spiritRows(plays)
  return (
    <>
      {never.length > 0 && (
        <Card>
          <h2 className="font-semibold">Mai provati</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {never.map((name) => (
              <Button key={name} variant="ghost" onClick={() => onOpen(name)}>
                {name}
              </Button>
            ))}
          </div>
        </Card>
      )}
      <Card className="overflow-hidden p-0!">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((r) => (
            <li key={r.name}>
              <button
                type="button"
                onClick={() => onOpen(r.name)}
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
