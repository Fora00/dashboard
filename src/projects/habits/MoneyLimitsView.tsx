import type { Habit, HabitDayState } from '../../lib/db'
import { buildRecap, recapPeriod, type MeasuredWeek } from './habitRecapData'
import type { AppsByWeek } from './habitMeasure'
import { euros, STALE_DAYS } from './habitMoney'
import { shiftDayKey, weekStart } from './habitStats'
import { limitsSummary } from './habitSummary'

/** Weeks shown: this one and the three before. */
const WEEKS = 4

interface Props {
  habit: Habit
  /** This habit's day states and slips per day (habitDaysMaps). */
  states: ReadonlyMap<string, HabitDayState>
  slips: ReadonlyMap<string, number>
  /** Carries the Soldi snapshot (`.money`). */
  apps: AppsByWeek
  today: string
}

const fmtWeek = (monday: string) =>
  new Date(`${monday}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })

/** The per-category view of a money habit (Habit.measure 'money', habitMoney.ts):
 *  for the last weeks, each category's spend so far in the month against the
 *  pro-rated share of its monthly limit. Weeks without a fresh Soldi import
 *  are "da verificare". Plain list, mobile-first; same shape as AppLimitsView. */
export function MoneyLimitsView({ habit, states, slips, apps, today }: Props) {
  const monday = weekStart(today)
  const weeks: MeasuredWeek[] = Array.from({ length: WEEKS }, (_, i) => shiftDayKey(monday, -7 * i)).flatMap((week) => {
    const [row] = buildRecap(
      [habit],
      new Map([[habit.id, states]]),
      new Map(),
      recapPeriod('week', week),
      today,
      undefined,
      new Map([[habit.id, slips]]),
      apps,
    )
    const m = row?.measured?.weeks[0]
    return m && m.manualHit !== null ? [m] : []
  })
  const limits = habit.measureMoney ?? []

  return (
    <details aria-label="Limiti spese" className="group rounded-xl border border-slate-200 dark:border-slate-800">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition-transform group-open:rotate-90">
          ›
        </span>
        <span className="font-medium">💶 Limiti spese</span>
        <span className="min-w-0 truncate text-slate-500 dark:text-slate-400">
          · {limitsSummary(limits.length, weeks, limits.length === 1 ? 'categoria' : 'categorie')}
        </span>
      </summary>
      <div className="space-y-3 px-3 pb-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Verifica dai totali di Soldi: speso finora nel mese contro la quota del limite (limite × giorni passati /
          giorni del mese). Senza un import degli ultimi {STALE_DAYS} giorni la settimana resta da verificare.
        </p>
        <ul className="space-y-1 text-sm">
          {limits.map((l) => (
            <li key={l.category} className="flex min-h-8 items-center justify-between gap-2">
              <span className="truncate">{l.category}</span>
              <span className="shrink-0 text-slate-500 tabular-nums dark:text-slate-400">
                {l.monthly === null ? 'budget di Soldi' : `${euros(l.monthly)}/mese`}
              </span>
            </li>
          ))}
        </ul>
        {weeks.length === 0 && <p className="text-sm text-slate-500">Nessuna settimana ancora.</p>}
        <ul className="space-y-2">
          {weeks.map((w) => {
            const e = w.evidence?.kind === 'money' ? w.evidence : null
            return (
              <li key={w.week} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium">
                    Sett. {fmtWeek(w.week)}
                    {w.week === monday && <span className="ml-1 text-xs text-slate-500">(questa)</span>}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                      w.hit === null
                        ? 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                        : w.atMinimo
                          ? 'bg-lime-300/30 text-lime-800 dark:text-lime-300'
                          : w.hit
                            ? 'bg-emerald-400/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-400/20 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {w.hit === null ? 'da verificare' : w.atMinimo ? 'al minimo 🌱' : w.hit ? 'ok ✓' : 'mancata'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-300">
                  spuntate {w.manual}
                  {e ? ` · dati al ${e.asOf.slice(8, 10)}/${e.asOf.slice(5, 7)} (giorno ${e.day}/${e.days})` : ''}
                </p>
                {e ? (
                  <ul className="mt-2 space-y-0.5 text-xs">
                    {e.cats.map((c) => (
                      <li key={c.category} className="flex min-h-6 items-center justify-between gap-2">
                        <span className="truncate">{c.category}</span>
                        <span
                          className={`shrink-0 tabular-nums ${c.over > 0 ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}
                        >
                          {c.spent === null
                            ? 'non in Soldi: nessun dato'
                            : c.limit === null
                              ? `${euros(c.spent)} · nessun budget`
                              : `${euros(c.spent)} / ${euros(c.allowed)}${c.over ? ` → +${euros(c.over)}` : ' ✓'}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Nessun import recente in Soldi: da verificare.</p>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </details>
  )
}
