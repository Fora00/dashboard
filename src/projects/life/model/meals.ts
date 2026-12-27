import type { MealEntry } from '../../../lib/db'
import { averageOfFullDays, dayTotals, isFullDay, type DayTotals } from '../../meal-diary/nutrition.ts'
import { weekDays } from './dates.ts'

// What the week's meal-diary entries add up to, for the Life week screen and
// the /settimana export. Pure: callers pass the entries (any days; only the
// week's seven are used).

export interface MealsDay {
  day: string
  entries: MealEntry[]
  totals: DayTotals
}

export interface MealsWeek {
  /** Days that have at least one entry, Monday first. */
  days: MealsDay[]
  /** Days that are over and have calories on every entry: the denominator of the averages. */
  fullDays: number
  /** Average per full day, rounded; null when there is none. */
  average: { kcal: number; proteinG: number; carbsG: number; fatG: number } | null
  /** Some counted value is an estimate. */
  approximate: boolean
}

const MEAL_ORDER: Readonly<Record<string, number>> = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 }

// Unknown meal values sort after the known ones (never NaN, so the sort stays stable).
function mealRank(meal: string): number {
  return MEAL_ORDER[meal] ?? 99
}

export function summarizeMealsWeek(meals: readonly MealEntry[], week: string, today: string): MealsWeek {
  const days: MealsDay[] = []
  for (const day of weekDays(week)) {
    const entries = meals
      .filter((m) => m.day === day)
      .sort((a, b) => mealRank(a.meal) - mealRank(b.meal) || a.createdAt - b.createdAt)
    if (entries.length) days.push({ day, entries, totals: dayTotals(entries) })
  }
  const points = days.map((d) => ({ day: d.day, ...d.totals }))
  const avg = averageOfFullDays(points, today)
  return {
    days,
    fullDays: avg?.days ?? 0,
    average: avg && { kcal: avg.kcal, proteinG: avg.proteinG, carbsG: avg.carbsG, fatG: avg.fatG },
    approximate: points.some((p) => isFullDay(p, today) && p.approximate),
  }
}
