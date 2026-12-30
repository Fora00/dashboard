import type { Habit, HabitDayState } from '../../lib/db'
import { runSafe } from '../../lib/runSafe'
import { HabitSheets } from './HabitSheets'
import { isAutomaticOn } from './habitAutomatic'
import { displayCell, habitBounds } from './habitDayStates'
import type { HabitDaysData } from './habitDaysData'
import { isDoneState } from './habitLevels'
import { STATE_ICON } from './habitStates'
import { shiftDayKey } from './habitStats'
import { tapHabit } from './habitTap'
import { useHabitSheets } from './useHabitSheets'

function stateText(habit: Habit, state: HabitDayState | undefined, automatic: boolean): string {
  switch (state) {
    case 'done':
      return 'Pieno'
    case 'floor':
      return 'Minimo'
    case 'over':
      return 'Over'
    case 'skip':
      return 'Riposo'
    case 'unverified':
      return 'dati non arrivati'
    case 'fail':
      return habit.direction === 'avoid' ? 'Scivolone' : 'Saltata'
    default:
      return automatic ? 'nessun dato' : habit.direction === 'avoid' ? 'nessuno scivolone' : 'non segnata'
  }
}

/**
 * Yesterday's habits, one row each (Life → Ieri): a tap marks or clears Pieno, ⋯
 * opens the habit's sheet, whose "Ieri" block has the other levels. An automatic
 * or "don't" habit opens the sheet on the tap too. `data` and `today` are today's.
 */
export function HabitsYesterday({ data, today }: { data: HabitDaysData; today: string }) {
  const [sheet, dispatch] = useHabitSheets()
  const day = shiftDayKey(today, -1)
  const rows = data.active.flatMap((habit) => {
    const states = data.states.get(habit.id) ?? new Map<string, HabitDayState>()
    const cell = displayCell(habit, day, states.get(day), today, habitBounds(habit, states))
    return cell === 'before' || cell === 'after' ? [] : [{ habit, state: states.get(day) }]
  })
  if (rows.length === 0) return null

  return (
    <section aria-label="Abitudini di ieri">
      <h2 className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
        ✅ Abitudini di ieri{' '}
        <span className="font-normal text-slate-500 dark:text-slate-400">
          {rows.filter((r) => isDoneState(r.state)).length}/{rows.length}
        </span>
      </h2>
      <ul className="space-y-2">
        {rows.map(({ habit, state }) => {
          const automatic = isAutomaticOn(habit, day)
          const count = data.counts.get(habit.id)?.get(day) ?? 0
          const perDay = habit.perDay ?? 1
          const text = perDay > 1 && count > 0 ? `${count}/${perDay}` : stateText(habit, state, automatic)
          const open = () => dispatch({ kind: 'detail', id: habit.id })
          const tap = () =>
            void runSafe(async () => {
              await tapHabit(habit, { state: state ?? 'open', count, slips: 0, today: day })
            }, 'Salvataggio non riuscito')()
          return (
            <li key={habit.id} className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`${habit.name}, ieri: ${text}`}
                onClick={automatic || habit.direction === 'avoid' ? open : tap}
                className={`flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl border px-4 py-2 text-left ${
                  isDoneState(state)
                    ? 'border-emerald-400/60 bg-emerald-400/10'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800/50'
                }`}
              >
                <span aria-hidden="true">{habit.emoji}</span>
                <span className="min-w-0 flex-1 break-words">{habit.name}</span>
                <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                  {state && <span aria-hidden="true">{STATE_ICON[state]} </span>}
                  {text}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Altro per ${habit.name}`}
                onClick={open}
                className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                ⋯
              </button>
            </li>
          )
        })}
      </ul>
      <HabitSheets data={data} today={today} sheet={sheet} dispatch={dispatch} />
    </section>
  )
}
