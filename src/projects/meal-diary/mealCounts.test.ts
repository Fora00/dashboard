import { describe, expect, it } from 'vitest'
import type { MealEntry, MealKind } from '../../lib/db'
import { mealCounts } from './mealCounts'

const e = (day: string, meal: MealKind = 'lunch', kcal: number | null = 500): MealEntry =>
  ({
    id: `${day}-${meal}-${Math.random()}`,
    day,
    meal,
    text: 'x',
    weighed: false,
    grams: null,
    kcal,
    proteinG: null,
    carbsG: null,
    fatG: null,
    estimated: false,
    createdAt: 0,
  }) as MealEntry

describe('mealCounts', () => {
  it('is empty with no entries', () => {
    expect(mealCounts([], '2026-12-10')).toEqual({
      days7: 0,
      days30: 0,
      perDay: null,
      byKind: { breakfast: 0, lunch: 0, dinner: 0, snack: 0 },
      longestGap: 0,
      toEstimate: 0,
    })
  })
  it('counts days in 7 and 30, entries per day, kinds and entries to estimate', () => {
    const c = mealCounts(
      [
        e('2026-12-10', 'breakfast', null),
        e('2026-12-10', 'dinner'),
        e('2026-12-01'),
        e('2026-11-15', 'snack', null),
        e('2026-10-01'),
      ],
      '2026-12-10',
    )
    expect(c.days7).toBe(1)
    expect(c.days30).toBe(3)
    expect(c.perDay).toBe(1.3)
    expect(c.byKind).toEqual({ breakfast: 1, lunch: 1, dinner: 1, snack: 1 })
    expect(c.toEstimate).toBe(2)
  })
  it('finds the longest run of empty days, up to today', () => {
    expect(mealCounts([e('2026-12-01'), e('2026-12-05')], '2026-12-10').longestGap).toBe(5)
    expect(mealCounts([e('2026-12-01'), e('2026-12-10')], '2026-12-10').longestGap).toBe(8)
  })
})
