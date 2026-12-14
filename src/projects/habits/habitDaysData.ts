// Everything the Habits views derive from the stored habits and checks, in one
// place: per-habit day maps, the lifeboard data, lifetime wins, the active and
// archived lists and today's done count. Pure; `useHabitDays` is the live hook.

import type { Habit, HabitCheck, LifeAutoDayData } from '../../lib/db'
import { habitDaysMaps, type HabitDaysMaps } from './habitDayStates'
import { hasStarted } from './habitStates'
import { isDoneState } from './habitLevels'
import { buildLifeboard, type DayData } from './lifeboardData'
import type { AppsByWeek } from './habitMeasure'

export interface HabitDaysData extends HabitDaysMaps {
  /** Every habit, archived too, oldest first. */
  habits: Habit[]
  checks: HabitCheck[]
  boardData: Map<string, DayData>
  /** Lifetime wins (lifeboard boxes) per habit id. */
  wins: Map<string, number>
  /** Not archived and started (a planned cycle stays hidden until its start day). */
  active: Habit[]
  archived: Habit[]
  /** Active habits done today (Minimo, Pieno or Over). */
  doneToday: number
  /** Sunday "App più usate" answers by week (Life), for app-limits habits (habitMeasure.ts). */
  appsByWeek: AppsByWeek
  /** HB-AUTO2: per-day counts (life_auto_days: Notion sessions, chats reached); empty when no habit reads them. */
  autoDays: ReadonlyMap<string, LifeAutoDayData>
}

export function deriveHabitDays(
  habits: readonly Habit[],
  checks: readonly HabitCheck[],
  today: string,
  appsByWeek: AppsByWeek = new Map(),
  autoDays: ReadonlyMap<string, LifeAutoDayData> = new Map(),
): HabitDaysData {
  const maps = habitDaysMaps(habits, checks, today)
  const boardData = new Map<string, DayData>()
  for (const h of habits)
    boardData.set(h.id, {
      states: maps.states.get(h.id)!,
      counts: maps.counts.get(h.id)!,
      amounts: maps.amounts.get(h.id)!,
    })
  const wins = new Map(buildLifeboard(habits, boardData).legend.map((l) => [l.habit.id, l.total]))
  // Alphabetical only (owner, 2026-12-07): no urgency or creation order.
  const byName = (a: Habit, b: Habit) => a.name.localeCompare(b.name, 'it', { sensitivity: 'base' })
  const active = habits.filter((h) => h.archivedAt === undefined && hasStarted(h, today)).sort(byName)
  const archived = habits.filter((h) => h.archivedAt !== undefined).sort(byName)
  const doneToday = active.filter((h) => isDoneState(maps.states.get(h.id)?.get(today))).length
  return {
    ...maps,
    habits: [...habits],
    checks: [...checks],
    boardData,
    wins,
    active,
    archived,
    doneToday,
    appsByWeek,
    autoDays,
  }
}
