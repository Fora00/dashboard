import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, LifeDayFocus } from '../../../lib/db'
import { addDays } from '../../../lib/dates'
import { insiemeDays, insiemeMarkdown, moodQuestion, pairings } from './insiemeData'

const habit = (id: string, over: Partial<Habit> = {}): Habit =>
  ({ id, name: id, emoji: '•', createdAt: new Date('2026-01-01T08:00:00').getTime(), ...over }) as Habit
const check = (habitId: string, day: string): HabitCheck =>
  ({ id: `${habitId}-${day}`, habitId, day, createdAt: 0 }) as HabitCheck
const focus = (day: string, slot: number, done: boolean): LifeDayFocus =>
  ({ id: `${day}:${slot}`, day, slot, title: 't', done, createdAt: 0, updatedAt: 0 }) as LifeDayFocus
const days = (n: number, from = '2026-03-02') => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('insiemeDays', () => {
  it('keeps only days with something logged and fills each part', () => {
    const climb = habit('climb', { engine: 'physical-health', emoji: '🧗', name: 'Arrampicata' })
    const d = insiemeDays(
      '2026-03-01',
      '2026-03-31',
      [climb],
      [check('climb', '2026-03-02')],
      [focus('2026-03-03', 0, true)],
      ['2026-03-03', '2026-03-03'],
      [{ week: '2026-03-02', mood: 2 }],
    )
    expect(d.map((x) => x.day)).toEqual(['2026-03-02', '2026-03-03'])
    expect(d[0]).toMatchObject({ body: true, meals: 0, oggi: null, mood: 2 })
    expect(d[1]).toMatchObject({ body: false, meals: 2, oggi: { done: 1, planned: 1 }, mood: 2 })
  })
})

describe('pairings', () => {
  const climb = habit('climb', { emoji: '🧗', name: 'Arrampicata' })
  it('needs at least 8 days on each side', () => {
    const ds = days(14)
    const checks = ds.slice(0, 7).map((d) => check('climb', d))
    const f = ds.map((d, i) => focus(d, 0, i < 7))
    expect(pairings(insiemeDays('2026-03-01', '2026-04-30', [climb], checks, f, [], []), [climb])).toEqual([])
  })
  it('shows both counts, biggest difference first, never more than 5', () => {
    const ds = days(22)
    const checks = ds.slice(0, 10).map((d) => check('climb', d))
    const f = ds.map((d, i) => focus(d, 0, i < 7 || (i >= 10 && i < 14)))
    const ps = pairings(insiemeDays('2026-03-01', '2026-04-30', [climb], checks, f, [], []), [climb])
    expect(ps[0]!.text).toBe('Giorni con 🧗 Arrampicata: Oggi completo 7/10 vs 4/12 negli altri')
    expect(ps.length).toBeLessThanOrEqual(5)
    expect(insiemeMarkdown(ps, 'ultimi 90 giorni')).toMatch(
      /^## Insieme \(ultimi 90 giorni; ≥ 8 days each side, not causes\)\n\n- Giorni con 🧗/,
    )
    expect(insiemeMarkdown([], 'x')).toBe('')
  })
})

describe('pairings, noise', () => {
  it('drops gaps under 15 points', () => {
    const climb = habit('climb', { emoji: '🧗', name: 'Arrampicata' })
    const ds = days(20)
    const checks = ds.slice(0, 10).map((d) => check('climb', d))
    const f = ds.map((d, i) => focus(d, 0, i < 5 || (i >= 10 && i < 14)))
    expect(pairings(insiemeDays('2026-03-01', '2026-04-30', [climb], checks, f, [], []), [climb])).toEqual([])
  })
})

describe('moodQuestion', () => {
  it('finds the Sunday mood question by its label', () => {
    expect(
      moodQuestion([
        { id: 'q1', label: 'Una cosa che ho capito', type: 'text' },
        { id: 'q2', label: 'Umore della settimana', type: 'scale' },
      ] as never)?.id,
    ).toBe('q2')
  })
})
