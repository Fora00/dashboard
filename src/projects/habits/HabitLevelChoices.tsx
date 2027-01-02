import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { Habit, HabitCheck } from '../../lib/db'
import { Button } from '../../components/Button'
import { FOCUS_RING } from '../../components/focus'
import { setDayLevel } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { levelOfState, overAmountError, overUnit, type HabitLevelKey } from './habitLevels'
import { dataLevelNote, levelOptions, parseAmount, weekProgress } from './habitLevelOptions'
import { habitPath } from './habitRoute'

interface Props {
  habit: Habit
  day: string
  /** The day's stored state (done / floor / over ...), to mark the current level. */
  state: string | undefined
  dayChecks: readonly Pick<HabitCheck, 'status' | 'count'>[]
  /** Done days this week so far (habitStats week.done): a weekly habit shows "Questa settimana 1/3 (minimo 1)". */
  weekDone?: number | undefined
  /** Called after a level is saved (the sheet closes). */
  onDone: () => void
  /** False for a second day in the same sheet: the week line and the "level from the data" note show once. */
  showNotes?: boolean
  /** True where the Minimo has its own line above (HabitMinimoLine). */
  hideMinimoNote?: boolean
}

/** Selected-card tint per level: Minimo lime, Pieno emerald, Over violet, as in every view. */
const TONE: Record<HabitLevelKey, string> = {
  minimo: 'aria-pressed:border-lime-500 aria-pressed:bg-lime-500/10',
  pieno: 'aria-pressed:border-emerald-500 aria-pressed:bg-emerald-500/10',
  over: 'aria-pressed:border-violet-500 aria-pressed:bg-violet-500/10',
}

/** The hold sheet's check-in (HB2): Minimo, Pieno and Over as three cards, each
 *  with its exact value. Minimo and Pieno save on tap; Over opens a small
 *  amount row (optional, in the Pieno unit) and saves from there. A level the
 *  habit does not allow is disabled, with the reason under the cards. */
export function HabitLevelChoices({
  habit,
  day,
  state,
  dayChecks,
  weekDone,
  onDone,
  showNotes = true,
  hideMinimoNote = false,
}: Props) {
  const location = useLocation()
  const [overOpen, setOverOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const current = levelOfState(state)
  const unit = overUnit(habit)
  const week = weekDone === undefined || !showNotes ? null : weekProgress(habit, weekDone)
  const note = showNotes ? dataLevelNote(habit) : null
  const parsed = parseAmount(amount)
  const low = parsed === 'invalid' ? null : overAmountError(habit, parsed)
  const options = levelOptions(habit, dayChecks)
  const missing = options.filter((o) => o.needsValue && o.level !== 'over' && !(hideMinimoNote && o.level === 'minimo'))
  const refused = options.filter((o) => o.error)

  const save = (level: HabitLevelKey, amt?: number) => {
    void runSafe(setDayLevel, 'Salvataggio non riuscito')(habit.id, day, level, amt)
    setOverOpen(false)
    setAmount('')
    onDone()
  }

  return (
    <div className="space-y-2">
      {week && (
        <p data-testid="week-progress" className="text-sm text-slate-600 dark:text-slate-300">
          {week}
        </p>
      )}
      {note && (
        <p data-testid="data-level" className="text-sm text-slate-600 dark:text-slate-300">
          {note}
        </p>
      )}
      <div className={`grid gap-2 ${options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {options.map((o) => (
          <button
            key={o.level}
            type="button"
            aria-pressed={o.level === 'over' ? overOpen || current === 'over' : current === o.level}
            disabled={o.error !== null}
            onClick={() => (o.level === 'over' ? setOverOpen((v) => !v) : save(o.level))}
            className={`flex min-h-20 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-slate-200 bg-white px-1.5 py-2 text-center transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 ${TONE[o.level]} ${FOCUS_RING}`}
          >
            <span aria-hidden className="text-xl leading-none">
              {o.icon}
            </span>
            <span className="text-sm font-semibold">{o.label}</span>
            <span className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{o.detail || '—'}</span>
          </button>
        ))}
      </div>

      {overOpen && (
        <div className="flex items-center gap-2 flex-wrap rounded-xl bg-violet-500/10 p-2">
          <input
            type="text"
            inputMode="decimal"
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="quanto?"
            aria-label={`Quantità Over${unit ? ` (${unit})` : ''}`}
            aria-invalid={parsed === 'invalid' || low !== null}
            className="min-h-10 w-24 rounded-lg border border-slate-300 bg-white px-2 text-sm aria-invalid:border-rose-500 dark:border-slate-700 dark:bg-slate-900"
          />
          {unit && <span className="text-sm text-slate-600 dark:text-slate-300">{unit}</span>}
          <Button
            className="ml-auto"
            disabled={parsed === 'invalid' || low !== null}
            onClick={() => save('over', parsed === 'invalid' ? undefined : parsed)}
          >
            Salva Over
          </Button>
          {low && (
            <p role="status" className="w-full text-xs text-amber-700 dark:text-amber-300">
              {low} Se è meno, scegli Pieno o Minimo.
            </p>
          )}
        </div>
      )}

      {refused.map((o) => (
        <p key={o.level} className="text-xs text-slate-500 dark:text-slate-400">
          {o.icon} {o.label}: {o.error}
        </p>
      ))}
      {missing.length > 0 && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {missing.map((o) => o.label).join(' e ')} senza valore ·{' '}
          <Link
            to={habitPath(habit.id)}
            state={{ from: `${location.pathname}${location.search}` }}
            className="inline-flex min-h-10 items-center underline decoration-dotted"
          >
            imposta il valore
          </Link>
        </p>
      )}
    </div>
  )
}
