// Everything the Habits views derive from the stored habits and checks, in one
// place: per-habit day maps, lifetime wins, the active and
// archived lists and today's done count. Pure; `useHabitDays` is the live hook.

import type { Habit, HabitCheck, HabitDayState, LifeAutoDayData } from '../../lib/db'
import { habitDaysMaps, type HabitDaysMaps } from './habitDayStates'
import { hasStarted } from './habitStates'
import { isDoneState } from './habitLevels'
import { habitEndDay } from './habitStore'
import type { AppsByWeek } from './habitMeasure'

export interface HabitDaysData extends HabitDaysMaps {
  /** Every habit, archived too, oldest first. */
  habits: Habit[]
  checks: HabitCheck[]
  /** Lifetime wins per habit id (winsOn). They only go up: misses and rest days take nothing away. */
  wins: Map<string, number>
  /** Not archived and started (a planned cycle stays hidden until its start day). */
  active: Habit[]
  archived: Habit[]
  /** Today's count, one for the page, Life and the menu: "do" habits that can still be done today (not ended,
   *  not at rest), and how many are (Minimo, Pieno or Over). */
  doneToday: number
  totalToday: number
  /** Sunday "App più usate" answers by week (Life), for app-limits habits (habitMeasure.ts). */
  appsByWeek: AppsByWeek
  /** HB-AUTO2: per-day counts (life_auto_days: Notion sessions, chats reached); empty when no habit reads them. */
  autoDays: ReadonlyMap<string, LifeAutoDayData>
}

/** Wins on one day: a done day (Minimo, Pieno or Over) is one (or its taps on
 *  a multi-tap habit); partial taps count too. Nothing else is a win. */
export function winsOn(state: HabitDayState | undefined, taps: number | undefined): number {
  if (isDoneState(state)) return Math.max(1, taps ?? 1)
  return taps && taps > 0 ? taps : 0
}

export function deriveHabitDays(
  habits: readonly Habit[],
  checks: readonly HabitCheck[],
  today: string,
  appsByWeek: AppsByWeek = new Map(),
  autoDays: ReadonlyMap<string, LifeAutoDayData> = new Map(),
): HabitDaysData {
  const maps = habitDaysMaps(habits, checks, today)
  const wins = new Map(
    habits.map((h) => {
      const states = maps.states.get(h.id)!
      const counts = maps.counts.get(h.id)!
      const days = new Set([...states.keys(), ...counts.keys()])
      return [h.id, [...days].reduce((n, day) => n + winsOn(states.get(day), counts.get(day)), 0)]
    }),
  )
  // Alphabetical only (owner, 2026-12-07): no urgency or creation order.
  const byName = (a: Habit, b: Habit) => a.name.localeCompare(b.name, 'it', { sensitivity: 'base' })
  const active = habits.filter((h) => h.archivedAt === undefined && hasStarted(h, today)).sort(byName)
  const archived = habits.filter((h) => h.archivedAt !== undefined).sort(byName)
  const todo = active.filter((h) => {
    const end = habitEndDay(h)
    return (
      h.direction !== 'avoid' && (end === undefined || end >= today) && maps.states.get(h.id)?.get(today) !== 'skip'
    )
  })
  const doneToday = todo.filter((h) => isDoneState(maps.states.get(h.id)?.get(today))).length
  return {
    ...maps,
    habits: [...habits],
    checks: [...checks],
    wins,
    active,
    archived,
    doneToday,
    totalToday: todo.length,
    appsByWeek,
    autoDays,
  }
}
