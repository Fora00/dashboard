import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { Stat } from '../../components/Stat'
import { MUTED } from '../../components/text'
import type { SpiritPlay } from '../../lib/db'
import { ladder, tally, type Filter } from './history'
import { ADVERSARIES } from './score'

const WON = 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100'
const LOST = 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100'
const NEW = 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'

/** Games won against each adversary, level by level; a tap shows those games. */
export function Ladder({ plays, onPick }: { plays: readonly SpiritPlay[]; onPick: (f: Partial<Filter>) => void }) {
  const all = tally(plays)
  const unknown = plays.filter((p) => p.adversary === '').length
  const hours = Math.round(plays.reduce((sum, p) => sum + (p.minutes ?? 0), 0) / 60)
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="partite" value={String(all.plays)} />
        <Stat label="vittorie" value={String(all.won)} sub={`${Math.round((100 * all.won) / all.plays)}%`} />
        <Stat label="ore" value={String(hours)} />
      </div>
      <Card className="space-y-4">
        <p className={MUTED}>Vittorie su partite, per livello. Tocca una casella per vedere le partite.</p>
        {ADVERSARIES.map((a) => {
          const { levels, beaten } = ladder(plays, a.id)
          return (
            <section key={a.id}>
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-medium">{a.name}</h2>
                <span className={MUTED}>{beaten === null ? 'Mai battuto' : `Battuto fino al ${beaten}`}</span>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {levels.map((t, level) => (
                  <button
                    key={level}
                    type="button"
                    disabled={t.plays === 0}
                    aria-label={`${a.name}, livello ${level}: ${t.plays === 0 ? 'mai giocato' : `${t.won} vinte su ${t.plays}`}`}
                    onClick={() => onPick({ adversary: a.id, level: String(level) })}
                    className={`flex min-h-12 flex-col items-center justify-center rounded-lg tabular-nums ${FOCUS_RING} ${t.plays === 0 ? NEW : t.won > 0 ? WON : LOST}`}
                  >
                    <span className="text-[11px]">{level}</span>
                    <span className="text-sm font-semibold">{t.plays === 0 ? '–' : `${t.won}/${t.plays}`}</span>
                  </button>
                ))}
              </div>
            </section>
          )
        })}
        {unknown > 0 && <p className={MUTED}>{unknown} partite senza avversario riconosciuto: non sono nella scala.</p>}
      </Card>
    </>
  )
}
