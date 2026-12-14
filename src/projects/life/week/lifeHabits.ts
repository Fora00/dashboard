import type { HabitDaysData } from '../../habits/habitDaysData'
import { buildRecap, type RecapPeriod } from '../../habits/habitRecapData'
import { reasonLabel } from '../../habits/habitStates'
import { toLifeHabit, type LifeHabit } from '../model'
import { AUTOMATIC_FROM, isAutomatic } from '../../habits/habitAutomatic'

/** The live (active) Habits-page habits over a period, as the Life exports carry them. */
export function lifeHabitsFor(data: HabitDaysData | undefined, period: RecapPeriod, today: string): LifeHabit[] {
  if (!data) return []
  return buildRecap(
    data.active,
    data.states,
    data.notes,
    period,
    today,
    data.counts,
    data.slips,
    data.appsByWeek,
    data.amounts,
  ).map((r) => {
    const h = toLifeHabit(r, reasonLabel)
    // Marked by data alone in (part of) this period: the export says so (habitAutomatic.ts).
    const m = r.habit.measure
    return isAutomatic(r.habit) && period.to >= AUTOMATIC_FROM && (m === 'app-limits' || m === 'meal-diary')
      ? { ...h, automatic: m }
      : h
  })
}
