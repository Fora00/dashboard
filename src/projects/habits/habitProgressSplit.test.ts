import { describe, expect, it } from 'vitest'
import { barWidths, progressSplit } from './habitProgressSplit'
import { habitStats } from './habitStats'
import type { Habit, HabitDayState } from '../../lib/db'

const habit = (target: number, extra: Partial<Habit> = {}) =>
  ({
    target,
    createdAt: new Date(2026, 9, 1).getTime(),
    direction: 'build',
    ...extra,
  }) as unknown as Habit

const days = (entries: [string, HabitDayState][]) => new Map<string, HabitDayState>(entries)

describe('progressSplit', () => {
  it('splits the last 30 days into 🌱 ✅ ⚡', () => {
    const m = days([
      ['2026-10-20', 'floor'],
      ['2026-10-21', 'done'],
      ['2026-10-22', 'done'],
      ['2026-10-23', 'over'],
      ['2026-10-24', 'floor'],
    ])
    const split = progressSplit(habitStats(habit(7), m, '2026-10-25'))!
    expect(split.unit).toBe('days')
    expect(split.text).toBe('🌱 2 · ✅ 2 · ⚡ 1')
    expect(split.total).toBe(5)
    expect(split.label).toContain('2 al minimo, 2 pieni, 1 over')
  })

  it('weeks are classified by atMinimo / hit', () => {
    const split = progressSplit({
      streakUnit: 'weeks',
      done30: 0,
      floor30: 0,
      over30: 0,
      lastWeeks: [
        { start: 'a', done: 2, skipped: 0, expected: 2, status: 'hit', hit: true, atMinimo: false },
        { start: 'b', done: 1, skipped: 0, expected: 2, status: 'minimo', hit: true, atMinimo: true },
        { start: 'c', done: 0, skipped: 0, expected: 2, status: 'miss', hit: false, atMinimo: false },
        { start: 'd', done: 2, skipped: 0, expected: 2, status: 'hit', hit: true, atMinimo: false },
        { start: 'e', done: 1, skipped: 0, expected: 2, status: 'miss', hit: false, atMinimo: false },
      ],
    })!
    // only the last four: b c d e
    expect(split.text).toBe('ultime 4 settimane: ✅ 1 · 🌱 1 · ✕ 2')
  })
})

describe('barWidths', () => {
  it('omits empty parts and sums to 100', () => {
    const split = progressSplit(
      habitStats(
        habit(7),
        days([
          ['2026-10-20', 'floor'],
          ['2026-10-21', 'done'],
          ['2026-10-22', 'done'],
          ['2026-10-23', 'done'],
        ]),
        '2026-10-25',
      ),
    )!
    const w = barWidths(split)
    expect(w.map((p) => p.key)).toEqual(['minimo', 'pieno'])
    expect(w.reduce((n, p) => n + p.pct, 0)).toBeCloseTo(100)
  })
})
