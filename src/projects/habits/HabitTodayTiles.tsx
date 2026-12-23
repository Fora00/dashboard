import type { Dispatch } from 'react'
import type { Habit } from '../../lib/db'
import { runSafe } from '../../lib/runSafe'
import { setDayState } from '../../lib/habitSync'
import { displayCell, habitBounds } from './habitDayStates'
import type { HabitDaysData } from './habitDaysData'
import { daysBetween, habitStats, shiftDayKey, weekStart } from './habitStats'
import { tapHabit } from './habitTap'
import { HabitTile } from './HabitTile'
import { evidenceLine, latestEvidence } from './habitMeasure'
import { isMealDiary, isSlipMeasure, mealDiaryLine } from './habitMealDiary'
import { automaticTodayLine } from './habitAutomaticLines'
import type { HabitSort } from './habitSort'
import { habitUrgency, orderToday } from './habitUrgency'
import type { HabitSheetAction } from './useHabitSheets'

interface Props {
  data: HabitDaysData
  today: string
  habits: readonly Habit[]
  dispatch: Dispatch<HabitSheetAction>
  /** 'alpha' keeps `habits` as given (alphabetical); 'urgency' puts at-risk first and done today last. */
  sort: HabitSort
  /** Even tiles: name and one line (HabitTile). */
  compact?: boolean
}

/** Today's tiles with the tap / hold behaviour of the Habits page. The sheets (HabitSheets) are rendered by the caller, which
 *  owns the `useHabitSheets` state passed as `dispatch`. */
export function HabitTodayTiles({ data, today, habits, dispatch, sort, compact }: Props) {
  const tap = (habit: Habit) =>
    void runSafe(async () => {
      const next = await tapHabit(habit, {
        state: data.states.get(habit.id)?.get(today) ?? 'open',
        count: data.counts.get(habit.id)?.get(today) ?? 0,
        slips: data.slips.get(habit.id)?.get(today) ?? 0,
        today,
      })
      if (next === 'sheet') dispatch({ kind: 'slip', id: habit.id }) // a slip needs its reason
      if (next === 'detail') dispatch({ kind: 'detail', id: habit.id })
    }, 'Salvataggio non riuscito')()

  const all = habits.map((habit) => {
    const states = data.states.get(habit.id) ?? new Map()
    const st = states.get(today)
    const stats = habitStats(habit, states, today)
    return { habit, states, st, stats, urgency: habitUrgency(habit, stats, st ?? 'open', today) }
  })
  const rows = sort === 'urgency' ? orderToday(all) : all

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {rows.map(({ habit, states, st, stats, urgency }) => {
        const bounds = habitBounds(habit, states)
        const monday = weekStart(today)
        const measured = isSlipMeasure(habit)
          ? latestEvidence(habit, data.appsByWeek, monday, shiftDayKey(monday, -7), today)
          : null
        const autoLine = automaticTodayLine(habit, data, today)
        const measureLine = isMealDiary(habit)
          ? autoLine || mealDiaryLine(habit)
          : autoLine && measured
            ? `${autoLine} ${measured.week === monday ? 'Sett.' : 'Sett. scorsa'}: ${evidenceLine(measured.evidence)}`
            : autoLine
              ? autoLine
              : !habit.measure
                ? undefined
                : measured
                  ? `${measured.week === monday ? '' : 'sett. scorsa: '}${evidenceLine(measured.evidence)}`
                  : habit.measure === 'money'
                    ? 'da verificare: nessun import recente in Soldi'
                    : 'da verificare domenica'
        return (
          <HabitTile
            key={habit.id}
            habit={habit}
            compact={compact}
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
            measureLine={measureLine}
            risk={urgency.reason}
            count={data.counts.get(habit.id)?.get(today) ?? 0}
            slips={data.slips.get(habit.id)?.get(today) ?? 0}
            amount={data.amounts.get(habit.id)?.get(today)}
            onToggle={() => tap(habit)}
            onMore={() => dispatch({ kind: 'pick', id: habit.id, reasonFor: null })}
            onFloor={() => void runSafe(setDayState, 'Salvataggio non riuscito')(habit.id, today, 'floor')}
            onReset={() => dispatch({ kind: 'reset', id: habit.id })}
            onRest={() => dispatch({ kind: 'pick', id: habit.id, reasonFor: 'skip' })}
            onOpen={() => dispatch({ kind: 'detail', id: habit.id })}
          />
        )
      })}
    </ul>
  )
}
