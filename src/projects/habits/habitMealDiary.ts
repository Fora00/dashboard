// Meal-diary habits (Habit.measure 'meal-diary', 2026-12-01): a habit to DO,
// ticked by itself on every day the meal diary has at least
// `measureMealMin` entries (default 1). Pure: no React, no Dexie.
//
// The ticks are synthetic HabitChecks (`auto: 'meal-diary'`), added in memory
// next to the stored ones before the day states are derived, so every view
// (tiles, calendar, recaps, Life week rows, the week and month exports)
// counts them exactly like a tap. They are never stored or synced.
//
// Rules:
// - Levels (HB1c extension, owner 2026-12-02): Pieno = measureMealMin entries
//   (a plain done tick); more than Pieno = Over ⚡ (amount = the entries);
//   fewer but at least the habit's Minimo in entries (habitLevels.ts
//   minimoMeal) = Minimo 🌱 ('floor'); below the Minimo nothing.
// - Only the number of entries per day is read: never the meal text.
// - Before 14/12/2026: a day with any stored check of the habit (done,
//   floor, rest, missed) keeps it: a manual mark wins.
// - From 14/12/2026 (habitAutomatic.ts automaticFrom) the diary is the only
//   source: stored hand checks are dropped before this runs
//   (habitAppLimitsDays.ts withAutomaticChecks), and there are no hand controls.
// - A day without enough entries gets nothing: it stays unmarked (not done),
//   never missed by the diary, and from 14/12 no rest days either.
// - Only days inside the habit's life: from its start (creation or cycle
//   start) to its end (archived, or closed), and never after today.
// - Each day reads the rules valid that day (habitVersions.ts habitOn): the
//   measure, the entries for Pieno and the Minimo of that day.

import type { Habit, HabitCheck } from '../../lib/db'
import { cleanMealMin } from '../../lib/habitCaps'
import { habitEndDay, habitStartDay } from './habitStore'
import { minimoMeal } from './habitLevels'
import { everHad, habitOn } from './habitVersions'

/** True for a habit ticked by the meal diary. */
export function isMealDiary(h: Pick<Habit, 'measure'>): boolean {
  return h.measure === 'meal-diary'
}

/** True for a habit measured by slips (app limits, money): a "don't" habit checked against data. */
export function isSlipMeasure(h: Pick<Habit, 'measure'>): boolean {
  return h.measure === 'app-limits' || h.measure === 'money'
}

/** Entries a day needs for a meal-diary habit (1 when unset). */
export function mealMinOf(h: Pick<Habit, 'measureMealMin'>): number {
  return cleanMealMin(h.measureMealMin ?? 1)
}

/** How many meal entries each day has. Takes only the day of each entry. */
export function mealDayCounts(entries: Iterable<{ day: string }>): Map<string, number> {
  const out = new Map<string, number>()
  for (const { day } of entries) out.set(day, (out.get(day) ?? 0) + 1)
  return out
}

/** The id of an automatic tick (stable, so React keys and dedupes stay calm). */
export function autoCheckId(habitId: string, day: string): string {
  return `auto:meal-diary:${habitId}:${day}`
}

/**
 * The stored checks plus one automatic check per meal-diary habit and day with
 * at least its Minimo (or, without one, its Pieno) of entries, unless the day
 * already has a stored check of that habit: done at Pieno, 'floor' between the
 * Minimo and Pieno, 'over' (amount = entries) past Pieno. Returns `checks`
 * itself when nothing is added.
 */
export function withMealDiaryChecks(
  habits: readonly Habit[],
  checks: readonly HabitCheck[],
  mealCounts: ReadonlyMap<string, number>,
  today: string,
): HabitCheck[] {
  const diary = habits.filter((h) => everHad(h, isMealDiary))
  if (diary.length === 0 || mealCounts.size === 0) return checks as HabitCheck[]
  const marked = new Set<string>()
  for (const c of checks) marked.add(`${c.habitId}|${c.day}`)
  const auto: HabitCheck[] = []
  for (const h of diary) {
    const start = habitStartDay(h)
    const end = habitEndDay(h)
    const last = end !== undefined && end < today ? end : today
    for (const [day, n] of mealCounts) {
      if (day < start || day > last || marked.has(`${h.id}|${day}`)) continue
      const rules = habitOn(h, day)
      if (!isMealDiary(rules)) continue
      const min = mealMinOf(rules)
      const floor = minimoMeal(rules) ?? min
      if (n < floor) continue
      const level: Partial<HabitCheck> = n > min ? { status: 'over', amount: n } : n < min ? { status: 'floor' } : {}
      auto.push({ id: autoCheckId(h.id, day), habitId: h.id, day, createdAt: 0, auto: 'meal-diary', ...level })
    }
  }
  return auto.length ? [...checks, ...auto] : (checks as HabitCheck[])
}

/** The tile and detail line of a meal-diary habit. */
export function mealDiaryLine(h: Pick<Habit, 'measureMealMin'>): string {
  const min = mealMinOf(h)
  return min === 1
    ? 'si spunta da sola quando scrivi nel diario pasti'
    : `si spunta da sola con almeno ${min} voci nel diario pasti`
}
