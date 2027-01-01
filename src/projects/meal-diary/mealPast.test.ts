import { describe, expect, it } from 'vitest'
import type { MealEntry } from '../../lib/db'
import { pastNumbers, usualLines } from './mealPast'

// RV5: numbers are copied by themselves, so a wrong match would put wrong calories in the diary unseen.

const entry = (day: string, text: string, kcal: number | null, more: Partial<MealEntry> = {}): MealEntry => ({
  id: `${day}-${text}`,
  day,
  meal: 'lunch',
  text,
  weighed: false,
  grams: null,
  kcal,
  proteinG: null,
  carbsG: null,
  fatG: null,
  estimated: false,
  createdAt: 0,
  updatedAt: 0,
  ...more,
})
const past = [
  entry('2026-12-01', '80g pasta al pesto', 400, { proteinG: 12 }),
  entry('2026-12-10', '80g Pasta al  pesto', 450, { proteinG: 14 }),
  entry('2026-12-20', '80g pasta al pesto', null),
]

describe('pastNumbers', () => {
  it.each([
    ['80g pasta al pesto', 450],
    [' 80G PASTA al pesto ', 450],
    ['100g pasta al pesto', undefined],
    ['pasta al pesto', undefined],
    ['80g pasta al pesto e insalata', undefined],
    ['', undefined],
  ])('%j', (text, kcal) => {
    expect(pastNumbers(text, past)?.kcal).toBe(kcal)
  })

  it('always an estimate, even when copied from typed numbers', () => {
    expect(pastNumbers('80g pasta al pesto', past)).toMatchObject({ proteinG: 14, estimated: true })
  })
})

describe('usualLines', () => {
  it('this meal only, lately, written twice or more, and not already in the day', () => {
    const entries = [
      entry('2026-12-01', 'riso e ceci', null),
      entry('2026-12-09', 'Riso  e ceci', null),
      entry('2026-12-02', 'minestrone', null),
      entry('2026-12-03', 'minestrone', null),
      entry('2026-12-04', 'minestrone', null),
      entry('2026-12-05', 'una volta sola', null),
      entry('2026-12-06', 'yogurt', null, { meal: 'snack' }),
      entry('2026-12-07', 'yogurt', null, { meal: 'snack' }),
      entry('2026-08-01', 'gazpacho', null),
      entry('2026-08-02', 'gazpacho', null),
    ]
    expect(usualLines('lunch', '2026-12-10', entries)).toEqual(['minestrone', 'Riso  e ceci'])
    const today = entry('2026-12-10', 'Minestrone', null)
    expect(usualLines('lunch', '2026-12-10', [...entries, today])).toEqual(['Riso  e ceci'])
  })
})
