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
// - Levels (HB1c extension, owner 2026-12-02; the rule is habitCountDays.ts,
//   shared with the HB-AUTO2 measures): Pieno = measureMealMin entries
//   (a plain done tick); more than Pieno = Over ⚡ (amount = the entries);
//   fewer but at least the habit's Minimo in entries (habitLevels.ts
//   minimoMeal) = Minimo 🌱 ('floor'); below the Minimo nothing.
// - Only the day and the kind of each entry are read: never the meal text.
// - From MEALS_ONLY_FROM (owner, 2027-01-01) a day counts its meals: breakfast,
//   lunch and dinner, once each however many entries they have; snacks don't
//   count. Before that day every entry counts, so the past stays as it was.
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

import type { Habit, HabitCheck, MealEntry } from '../../lib/db'
import { cleanMealMin } from '../../lib/habitCaps'
import { habitEndDay, habitStartDay } from './habitStore'
import { minimoMeal } from './habitLevels'
import { everHad, habitOn } from './habitVersions'
import { countCheckId, countDayCheck } from './habitCountDays'

/** True for a habit ticked by the meal diary. */
export function isMealDiary(h: Pick<Habit, 'measure'>): boolean {
  return h.measure === 'meal-diary'
}

/** True for a habit measured by slips (app limits): a "don't" habit checked against data. */
export function isSlipMeasure(h: Pick<Habit, 'measure'>): boolean {
  return h.measure === 'app-limits'
}

/** Entries a day needs for a meal-diary habit (1 when unset). */
export function mealMinOf(h: Pick<Habit, 'measureMealMin'>): number {
  return cleanMealMin(h.measureMealMin ?? 1)
}

/** The first day that counts meals (snacks out) instead of entries. */
export const MEALS_ONLY_FROM = '2027-01-01'

/** What each day counts for the habit: its entries before MEALS_ONLY_FROM, its different meals (no snacks) from then on. */
export function mealDayCounts(entries: Iterable<Pick<MealEntry, 'day' | 'meal'>>): Map<string, number> {
  const out = new Map<string, number>()
  const seen = new Set<string>()
  for (const { day, meal } of entries) {
    if (day >= MEALS_ONLY_FROM) {
      if (meal === 'snack' || seen.has(`${day}|${meal}`)) continue
      seen.add(`${day}|${meal}`)
    }
    out.set(day, (out.get(day) ?? 0) + 1)
  }
  return out
}

/** The id of an automatic tick (stable, so React keys and dedupes stay calm). */
export function autoCheckId(habitId: string, day: string): string {
  return countCheckId('meal-diary', habitId, day)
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
      const mark = countDayCheck('meal-diary', h.id, day, n, mealMinOf(rules), minimoMeal(rules))
      if (mark) auto.push(mark)
    }
  }
  return auto.length ? [...checks, ...auto] : (checks as HabitCheck[])
}

/** The tile and detail line of a meal-diary habit. */
export function mealDiaryLine(h: Pick<Habit, 'measureMealMin'>): string {
  const min = mealMinOf(h)
  return min === 1
    ? 'si spunta da sola quando scrivi un pasto nel diario (snack esclusi)'
    : `si spunta da sola con almeno ${min} pasti nel diario (snack esclusi)`
}
