import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck } from '../../lib/db'
import { habitDaysMaps } from './habitDayStates'
import { deriveHabitDays } from './habitDaysData'
import { recapPeriod } from './habitRecapData'
import { lifeHabitsFor } from '../life/week/lifeHabits'
import { weekHabitLine } from '../life/model/habits'
import { storedDaysOf } from './habitRoute'
import {
  autoCheckId,
  isMealDiary,
  isSlipMeasure,
  mealDayCounts,
  mealDiaryLine,
  mealMinOf,
  withMealDiaryChecks,
} from './habitMealDiary'

const TODAY = '2026-11-25' // a Wednesday
const created = new Date('2026-11-16T12:00').getTime() // Monday of the week before

const habit = (extra: Partial<Habit> = {}): Habit => ({
  id: 'h1',
  name: 'Habit A',
  emoji: '•',
  createdAt: created,
  direction: 'do',
  target: 4,
  measure: 'meal-diary',
  ...extra,
})
const check = (day: string, extra: Partial<HabitCheck> = {}): HabitCheck => ({
  id: `c-${day}`,
  habitId: 'h1',
  day,
  createdAt: 1,
  ...extra,
})
// Placeholder entries: only `day` is ever read.
const counts = (...days: string[]) => mealDayCounts(days.map((day) => ({ day })))

describe('meal-diary kind helpers', () => {
  it('tells the kinds apart', () => {
    expect(isMealDiary(habit())).toBe(true)
    expect(isSlipMeasure(habit())).toBe(false)
    expect(isSlipMeasure(habit({ measure: 'money' }))).toBe(true)
    expect(isSlipMeasure(habit({ measure: 'app-limits' }))).toBe(true)
    expect(isMealDiary(habit({ measure: undefined }))).toBe(false)
  })
  it('defaults the minimum to 1 and caps it at 10', () => {
    expect(mealMinOf(habit())).toBe(1)
    expect(mealMinOf(habit({ measureMealMin: 3 }))).toBe(3)
    expect(mealMinOf(habit({ measureMealMin: 99 }))).toBe(10)
    expect(mealMinOf(habit({ measureMealMin: 0 }))).toBe(1)
    expect(mealDiaryLine(habit())).toContain('diario pasti')
    expect(mealDiaryLine(habit({ measureMealMin: 3 }))).toContain('almeno 3 voci')
  })
  it('counts entries per day, from the day alone', () => {
    expect([...counts('2026-11-23', '2026-11-23', '2026-11-24')]).toEqual([
      ['2026-11-23', 2],
      ['2026-11-24', 1],
    ])
  })
})

describe('withMealDiaryChecks', () => {
  it('ticks every day with entries, inside the habit life, never after today', () => {
    const out = withMealDiaryChecks(
      [habit()],
      [],
      counts('2026-11-10', '2026-11-23', '2026-11-24', '2026-11-26'),
      TODAY,
    )
    // 11-10 is before the habit was created; 11-26 is after today.
    expect(out.map((c) => c.day).sort()).toEqual(['2026-11-23', '2026-11-24'])
    expect(out[0]).toMatchObject({ id: autoCheckId('h1', out[0]!.day), auto: 'meal-diary', habitId: 'h1' })
    expect(out[0]).not.toHaveProperty('status')
  })

  it('a stored check of the day always wins (rest, missed or a manual tick)', () => {
    const stored = [check('2026-11-23', { status: 'skip', note: 'Reason A' }), check('2026-11-24', { status: 'fail' })]
    const out = withMealDiaryChecks([habit()], stored, counts('2026-11-23', '2026-11-24', '2026-11-25'), TODAY)
    expect(out.filter((c) => c.auto).map((c) => c.day)).toEqual(['2026-11-25'])
    expect(out.filter((c) => !c.auto)).toEqual(stored)
  })

  it('needs the minimum of entries, and leaves days without them unmarked', () => {
    const h = habit({ measureMealMin: 2 })
    const out = withMealDiaryChecks([h], [], counts('2026-11-23', '2026-11-23', '2026-11-24'), TODAY)
    expect(out.map((c) => c.day)).toEqual(['2026-11-23'])
    const states = habitDaysMaps([h], out, TODAY).states.get('h1')!
    expect(states.get('2026-11-23')).toBe('done')
    // One entry is not enough, and no entries is never a miss.
    expect(states.get('2026-11-24')).toBeUndefined()
    expect(states.get('2026-11-22')).toBeUndefined()
  })

  it('stops at the end of the habit (archived) and ignores other habits', () => {
    const archived = habit({ archivedAt: new Date('2026-11-23T20:00').getTime() })
    const other = habit({ id: 'h2', measure: undefined })
    const out = withMealDiaryChecks([archived, other], [], counts('2026-11-23', '2026-11-24'), TODAY)
    expect(out.map((c) => `${c.habitId} ${c.day}`)).toEqual(['h1 2026-11-23'])
  })

  it('returns the same array when there is nothing to add', () => {
    const stored = [check('2026-11-23')]
    expect(withMealDiaryChecks([habit({ measure: undefined })], stored, counts('2026-11-24'), TODAY)).toBe(stored)
    expect(withMealDiaryChecks([habit()], stored, new Map(), TODAY)).toBe(stored)
  })

  it('automatic ticks are not stored days (the calendar brush only clears real marks)', () => {
    const out = withMealDiaryChecks([habit()], [check('2026-11-23')], counts('2026-11-24'), TODAY)
    expect([...storedDaysOf(out, 'h1')]).toEqual(['2026-11-23'])
  })
})

describe('meal-diary habits in the Life week export', () => {
  it('reports done/target per week like any habit to do, without meal text', () => {
    const h = habit({ cycleStart: '2026-11-16' })
    const meals = [
      { day: '2026-11-16', text: 'Meal A' },
      { day: '2026-11-17', text: 'Meal B' },
      { day: '2026-11-19', text: 'Meal C' },
      { day: '2026-11-20', text: 'Meal D' },
    ]
    const checks = withMealDiaryChecks([h], [check('2026-11-18', { status: 'skip' })], mealDayCounts(meals), TODAY)
    const data = deriveHabitDays([h], checks, TODAY)
    const [row] = lifeHabitsFor(data, recapPeriod('week', '2026-11-16'), TODAY)
    const line = weekHabitLine(row!)
    expect(line).toContain('4 done')
    expect(line).toContain('1 rest')
    expect(line).toContain('target 4/week')
    expect(line).not.toMatch(/Meal [A-D]/)
  })
})
