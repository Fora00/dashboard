import { useState } from 'react'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Stat } from '../../components/Stat'
import { MUTED } from '../../components/text'
import type { BoardPlay } from '../../lib/db'
import { lengths, summary, wins } from './stats'
import { countText, dayText } from './text'

const PAGE = 30

/** The games of one title as BG Stats has them, newest first: for the titles without a section of their own. */
export function GamePlays({ plays }: { plays: readonly BoardPlay[] }) {
  const [shown, setShown] = useState(PAGE)
  const s = summary(plays, plays)
  const w = wins(plays)
  const company = w.coop.plays > 0 ? w.coop : w.versus
  const times = lengths(plays)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="ore segnate" value={(s.minutes / 60).toLocaleString('it-IT', { maximumFractionDigits: 0 })} />
        <Stat label="da solo" value={String(plays.filter((p) => p.alone).length)} />
        <Stat
          label="vinte in compagnia"
          value={company.plays > 0 ? `${company.won} su ${company.plays}` : '–'}
          sub={
            w.coop.plays === 0 && w.versus.plays > 0
              ? `a caso ${w.versus.expected.toLocaleString('it-IT', { maximumFractionDigits: 1 })}`
              : undefined
          }
        />
      </div>
      {times.length > 0 && (
        <Card>
          <h2 className="font-semibold">Quanto dura di solito</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {times.map((t) => (
              <li key={t.seats} className="flex justify-between gap-3">
                <span>{t.seats === 1 ? 'Da solo' : `In ${t.seats}`}</span>
                <span className="tabular-nums">
                  {t.minutes} min ({countText(t.plays)})
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card className="overflow-hidden p-0!">
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {plays.slice(0, shown).map((p) => (
            <li key={p.id} className="space-y-1 px-4 py-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{dayText(p.at)}</span>
                {p.alone && <span className={MUTED}>Da solo</span>}
              </div>
              <ul>
                {p.seats.map((s, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span className="min-w-0">
                      {s.player}
                      {s.role && `: ${s.role}`}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {[s.score, s.winner && '✓ Vince'].filter(Boolean).join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
              <p className={MUTED}>
                {[p.minutes !== null && `${p.minutes} min`, p.place, p.variant, p.comment && `“${p.comment}”`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      </Card>
      {plays.length > shown && (
        <Button variant="ghost" className="w-full" onClick={() => setShown(shown + PAGE)}>
          Mostra altre {Math.min(PAGE, plays.length - shown)}
        </Button>
      )}
    </div>
  )
}
