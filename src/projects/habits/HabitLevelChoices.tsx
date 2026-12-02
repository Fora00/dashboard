import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { Habit, HabitCheck } from '../../lib/db'
import { Button } from '../../components/Button'
import { setDayLevel } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { levelOfState } from './habitLevels'
import { levelOptions, parseAmount } from './habitLevelOptions'
import { habitPath } from './habitRoute'
import { habitLevels } from './habitLevels'

interface Props {
  habit: Habit
  day: string
  /** The day's stored state (done / floor / over ...), to mark the current level. */
  state: string | undefined
  dayChecks: readonly Pick<HabitCheck, 'status' | 'count'>[]
  /** Called after a level is saved (the sheet closes). */
  onDone: () => void
}

/** The hold sheet's check-in rows (HB2): Minimo, Pieno and Over, each with its
 *  exact value; Over takes an optional amount in the Pieno unit. A level the
 *  habit does not allow is disabled with the reason (dayLevelError). */
export function HabitLevelChoices({ habit, day, state, dayChecks, onDone }: Props) {
  const location = useLocation()
  const [amount, setAmount] = useState('')
  const current = levelOfState(state)
  const unit = habitLevels(habit).pieno?.unit
  const parsed = parseAmount(amount)
  const setLink = (
    <Link
      to={habitPath(habit.id)}
      state={{ from: `${location.pathname}${location.search}` }}
      className="inline-flex min-h-10 items-center text-xs text-slate-500 underline decoration-dotted"
    >
      imposta il valore
    </Link>
  )
  const save = (level: 'minimo' | 'pieno' | 'over', amt?: number) => {
    void runSafe(setDayLevel, 'Could not save')(habit.id, day, level, amt)
    onDone()
  }

  return (
    <div className="space-y-2">
      {levelOptions(habit, dayChecks).map((o) => (
        <div key={o.level} className="space-y-0.5">
          {o.level === 'over' && !o.error && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="quantità"
                aria-label={`Quantità Over${unit ? ` (${unit})` : ''}`}
                aria-invalid={parsed === 'invalid'}
                className="min-h-10 w-24 rounded-lg border border-slate-300 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              {unit && <span className="text-xs text-slate-500">{unit}</span>}
            </div>
          )}
          <Button
            variant="ghost"
            className="w-full justify-start aria-pressed:ring-2 aria-pressed:ring-slate-400"
            aria-pressed={current === o.level}
            disabled={o.error !== null || (o.level === 'over' && parsed === 'invalid')}
            onClick={() => save(o.level, o.level === 'over' && parsed !== 'invalid' ? parsed : undefined)}
          >
            <span aria-hidden>{o.icon}</span> {o.label}
            {o.detail && <span className="font-normal text-slate-500 dark:text-slate-400">· {o.detail}</span>}
          </Button>
          {o.error && <p className="text-xs text-slate-500">{o.error}</p>}
          {o.needsValue && o.level !== 'over' && (
            <p className="text-xs text-slate-500">
              {o.detail ? '' : 'Nessun valore. '}
              {setLink}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
