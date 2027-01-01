// OF10: the meal diary in counts that need no AI (owner rule: values come only from /meal-reconcile).
// Works offline on Dexie only. Pure. No meal times: entries carry no eating time, only the meal kind.
import type { MealEntry, MealKind } from '../../lib/db'
import { addDays } from '../../lib/dates'

export interface MealCounts {
  /** Days with at least one entry, in the last 7 and 30 days (today included). */
  days7: number
  days30: number
  /** Entries per logged day over the last 30 days (one decimal); null when nothing was logged. */
  perDay: number | null
  /** Entries per meal kind over the last 30 days. */
  byKind: Record<MealKind, number>
  /** Longest run of days with nothing logged, between the first logged day of the 30 and today. */
  longestGap: number
  /** Entries of the last 30 days with no calories yet: the size of the next /meal-reconcile. */
  toEstimate: number
  /** The days holding them, newest first. */
  toEstimateDays: string[]
}

export function mealCounts(entries: readonly MealEntry[], today: string): MealCounts {
  const from30 = addDays(today, -29)
  const from7 = addDays(today, -6)
  const recent = entries.filter((e) => e.day >= from30 && e.day <= today)
  const days = new Set(recent.map((e) => e.day))
  const byKind: Record<MealKind, number> = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 }
  for (const e of recent) byKind[e.meal]++
  const missing = recent.filter((e) => e.kcal === null)
  let longestGap = 0
  const first = [...days].sort()[0]
  if (first) {
    let run = 0
    for (let d = first; d <= today; d = addDays(d, 1)) {
      run = days.has(d) ? 0 : run + 1
      longestGap = Math.max(longestGap, run)
    }
  }
  return {
    days7: [...days].filter((d) => d >= from7).length,
    days30: days.size,
    perDay: days.size ? Math.round((10 * recent.length) / days.size) / 10 : null,
    byKind,
    longestGap,
    toEstimate: missing.length,
    toEstimateDays: [...new Set(missing.map((e) => e.day))].sort().reverse(),
  }
}
