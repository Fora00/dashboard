import type { Dispatch } from 'react'
import type { Habit } from '../../lib/db'
import { runSafe } from '../../lib/runSafe'
import { displayCell, habitBounds } from './habitDayStates'
import type { HabitDaysData } from './habitDaysData'
import { daysBetween, habitStats, shiftDayKey, weekStart } from './habitStats'
import { tapHabit } from './habitTap'
import { HabitTile } from './HabitTile'
import { habitUrgency } from './habitUrgency'
import { isProvisionalDay } from './habitAutoDays'
import { useClearUndo } from './useClearUndo'
import { dataUntilText } from './habitAutomaticLines'
import type { HabitSheetAction } from './useHabitSheets'

interface Props {
  data: HabitDaysData
  today: string
  habits: readonly Habit[]
  dispatch: Dispatch<HabitSheetAction>
}

/** Today's tiles with the tap / hold behaviour of the Habits page. The sheets (HabitSheets) are rendered by the caller, which
 *  owns the `useHabitSheets` state passed as `dispatch`. */
export function HabitTodayTiles({ data, today, habits, dispatch }: Props) {
  const { withUndo, undoBar } = useClearUndo()
  const tap = (habit: Habit) =>
    void runSafe(async () => {
      const next = await withUndo(habit, today, () =>
        tapHabit(habit, {
          state: data.states.get(habit.id)?.get(today) ?? 'open',
          count: data.counts.get(habit.id)?.get(today) ?? 0,
          slips: data.slips.get(habit.id)?.get(today) ?? 0,
          today,
          autoDays: data.autoDays,
        }),
      )
      if (next === 'sheet') dispatch({ kind: 'slip', id: habit.id }) // a slip needs its reason
      if (next === 'detail') dispatch({ kind: 'detail', id: habit.id })
    }, 'Salvataggio non riuscito')()

  const rows = habits.map((habit) => {
    const states = data.states.get(habit.id) ?? new Map()
    const st = states.get(today)
    const stats = habitStats(habit, states, today, { slips: data.slips.get(habit.id), apps: data.appsByWeek })
    return { habit, states, st, stats, risk: habitUrgency(habit, stats, st ?? 'open', today) }
  })

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {rows.map(({ habit, states, st, stats, risk }) => {
          const bounds = habitBounds(habit, states)
          const monday = weekStart(today)
          return (
            <HabitTile
              key={habit.id}
              habit={habit}
              stats={stats}
              state={st ?? 'open'}
              today={today}
              weekCells={
                stats.target === 7
                  ? Array.from({ length: 7 }, (_, i) => {
                      const day = shiftDayKey(monday, i)
                      return displayCell(habit, day, states.get(day), today, bounds)
                    })
                  : undefined
              }
              todayIndex={daysBetween(monday, today)}
              risk={risk}
              provisional={isProvisionalDay(habit, today, data.autoDays, today)}
              dataUntil={dataUntilText(states, today)}
              count={data.counts.get(habit.id)?.get(today) ?? 0}
              slips={data.slips.get(habit.id)?.get(today) ?? 0}
              amount={data.amounts.get(habit.id)?.get(today)}
              onToggle={() => tap(habit)}
              onMore={() => dispatch({ kind: 'pick', id: habit.id, reasonFor: null })}
              onOpen={() => dispatch({ kind: 'detail', id: habit.id })}
            />
          )
        })}
      </ul>
      {undoBar}
    </>
  )
}
