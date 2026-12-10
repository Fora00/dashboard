import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, LifeDayFocus } from '../../../lib/db'
import { levelOf, yearPixels } from './yearPixelsData'

const habit = (id: string, over: Partial<Habit> = {}): Habit =>
  ({ id, name: id, emoji: '•', createdAt: new Date('2026-01-01T08:00:00').getTime(), ...over }) as Habit
const check = (habitId: string, day: string, status?: HabitCheck['status']): HabitCheck =>
  ({ id: `${habitId}-${day}`, habitId, day, createdAt: 0, status }) as HabitCheck
const focus = (day: string, slot: number, done: boolean, cancelled = false): LifeDayFocus =>
  ({ id: `${day}-${slot}`, day, slot, title: 't', done, cancelled, createdAt: 0, updatedAt: 0 }) as LifeDayFocus

const cell = (weeks: ReturnType<typeof yearPixels>, day: string) =>
  weeks.flatMap((w) => w.days).find((d) => d?.day === day)

describe('yearPixels', () => {
  it('lays the year out in Monday-first weeks, with empty slots outside the year', () => {
    const w = yearPixels(2026, '2026-12-31', [], [], [])
    expect(w[0]!.week).toBe('2025-12-29')
    expect(w[0]!.days.slice(0, 3)).toEqual([null, null, null])
    expect(w[0]!.days[3]!.day).toBe('2026-01-01')
    expect(w.at(-1)!.days.filter(Boolean).at(-1)!.day).toBe('2026-12-31')
  })
  it('leaves days with nothing logged and future days empty', () => {
    const w = yearPixels(2026, '2026-06-10', [habit('a')], [check('a', '2026-06-11')], [])
    expect(cell(w, '2026-06-09')!.level).toBeNull()
    expect(cell(w, '2026-06-11')!.future).toBe(true)
    expect(cell(w, '2026-06-11')!.level).toBeNull()
  })
  it('averages habits done (against what they ask per day) and Oggi done of planned', () => {
    const habits = [habit('a'), habit('b'), habit('no', { direction: 'avoid' })]
    const w = yearPixels(
      2026,
      '2026-12-31',
      habits,
      [check('a', '2026-03-02'), check('b', '2026-03-02', 'skip'), check('no', '2026-03-02', 'fail')],
      [
        focus('2026-03-02', 0, true),
        focus('2026-03-02', 1, true),
        focus('2026-03-02', 2, false, true),
        focus('2026-03-02', 4, false),
      ],
    )
    // habits: 1 done of 2 asked = 0.5; Oggi: 2 of 2 (cancelled and Urgenze left out) = 1 → 0.75
    expect(cell(w, '2026-03-02')!.score).toBe(0.75)
    expect(cell(w, '2026-03-02')!.level).toBe(4)
  })
  it('a weekly habit asks less each day, and a day is capped at full', () => {
    const w = yearPixels(2026, '2026-12-31', [habit('w', { target: 2 })], [check('w', '2026-03-03')], [])
    expect(cell(w, '2026-03-03')!.score).toBe(1)
  })
  it('levels', () => {
    expect([0, 0.25, 0.5, 0.75, 1].map(levelOf)).toEqual([1, 2, 3, 4, 4])
  })
})
