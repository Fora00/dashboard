import type { HabitDaysData } from '../../habits/habitDaysData'
import { buildRecap, judgedRules, type RecapPeriod } from '../../habits/habitRecapData'
import { reasonLabel } from '../../habits/habitStates'
import { toLifeHabit, type LifeHabit } from '../model'
import { automaticFrom } from '../../habits/habitAutomatic'
import { reachTotal } from '../../habits/habitAutoDays'
import { periodChanges } from '../../habits/habitVersions'

/** The live (active) Habits-page habits over a period, as the Life exports carry them: judged by the rules
 *  valid then (habitVersions.ts), with the changes recorded in the period (HB-AUTO B2). */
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
    const changes = periodChanges(r.habit, period.from, period.to)
    const withChanges = changes.length ? { ...h, changes } : h
    // Marked by data alone in (part of) this period: the export says so (habitAutomatic.ts).
    const m = judgedRules(r).measure
    const from = automaticFrom(m)
    if (from === null || period.to < from || !m || m === 'money') return withChanges
    // HB-AUTO2: a chat-reach habit carries the people reached over the period.
    if (m === 'chat-reach')
      return { ...withChanges, automatic: m, reachPeople: reachTotal(data.autoDays, period.from, period.to) }
    return { ...withChanges, automatic: m }
  })
}
