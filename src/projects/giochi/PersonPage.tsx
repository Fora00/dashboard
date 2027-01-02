import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { FOCUS_RING_INSET } from '../../components/focus'
import { Stat } from '../../components/Stat'
import type { BoardPlay } from '../../lib/db'
import { Bars } from './Bars'
import { titlesOf, person } from './details'
import { gamePath } from './games'
import { timeline, wonByMe } from './stats'
import { dayText, decimal } from './text'

const TOP = 15

/** The games played with one person. */
export function PersonPage({ name, plays }: { name: string; plays: readonly BoardPlay[] }) {
  const { together, mine, theirs, coop } = person(plays, name)
  if (together.length === 0) return <EmptyState emoji="🎲" title="Nessuna partita con questa persona" />
  const years = timeline(together, '')
  const most = Math.max(...years.map((y) => y.plays))
  const hours = together.reduce((sum, p) => sum + (p.minutes ?? 0), 0) / 60
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="partite insieme" value={String(together.length)} />
        <Stat label="ore segnate" value={String(Math.round(hours))} />
        <Stat label="l’ultima" value={dayText(together[0]!.at)} />
      </div>
      {(mine.plays > 0 || coop.length > 0) && (
        <Card className="space-y-2 text-sm">
          <h2 className="font-semibold">Chi vince</h2>
          {mine.plays > 0 && (
            <p>
              Su {mine.plays} competitive: {mine.won} tue, {theirs} di {name}. A caso le tue sarebbero{' '}
              {decimal(mine.expected)}.
            </p>
          )}
          {coop.length > 0 && (
            <p>
              Cooperative: {coop.filter(wonByMe).length} vinte insieme su {coop.length}.
            </p>
          )}
        </Card>
      )}
      <Card>
        <h2 className="font-semibold">Anno per anno</h2>
        <Bars rows={years.map((y) => ({ label: y.key, text: String(y.plays), width: (100 * y.plays) / most }))} />
      </Card>
      <Card className="overflow-hidden p-0!">
        <h2 className="px-4 pt-4 font-semibold">A cosa giocate</h2>
        <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
          {titlesOf(together)
            .slice(0, TOP)
            .map((g) => (
              <li key={g.game}>
                <Link
                  to={gamePath(g.game)}
                  className={`flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm ${FOCUS_RING_INSET}`}
                >
                  <span className="min-w-0">{g.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {g.won} vinte su {g.plays}
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </Card>
    </div>
  )
}
