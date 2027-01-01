import { expect, it } from 'vitest'
import type { HabitWeekRow } from '../week/liveHabitRatios'
import { habitTallies, means, periodOf, periodRows } from './periods'

it.each([
  ['mese', '2026-12', 1, ['2027-01']],
  ['trimestre', '2026-11', 0, ['2026-10', '2026-11', '2026-12']],
  ['trimestre', '2027-02', -1, ['2026-10', '2026-11', '2026-12']],
] as const)('%s of %s moved by %i', (kind, month, by, months) => {
  expect(periodOf(kind, month, by).months).toEqual(months)
})

it('a week belongs to the month of its Monday, and none after the current one shows', () => {
  expect(periodRows(periodOf('mese', '2026-12'), '2026-12-28').map((r) => r.key)).toEqual([
    '2026-12-07',
    '2026-12-14',
    '2026-12-21',
    '2026-12-28',
  ])
  expect(periodRows(periodOf('mese', '2027-01'), '2026-12-28')).toEqual([])
  expect(periodRows(periodOf('anno', '2026-12'), '2026-12-28')).toHaveLength(12)
})

it('weeks without data are left out of the means, not counted as zero', () => {
  const point = (week: string, focus: number | null) => ({ week, current: false, at: 0, focus, habits: null, oggi: 50 })
  const weeks = new Set(['2026-12-07', '2026-12-14', '2026-12-21'])
  const points = [point('2026-12-07', 80), point('2026-12-14', null), point('2026-11-30', 10)]
  const moods = new Map([
    ['2026-12-07', 4],
    ['2026-12-21', 3],
  ])
  expect(means(points, moods, weeks)).toEqual({ focus: 80, habits: null, oggi: 50, mood: 3.5 })
})

it('a habit counts only finished weeks with a verdict', () => {
  const row = (hit: boolean | null, verified?: boolean) =>
    [{ id: 'a', emoji: '•', name: 'A', hit, ...(verified === undefined ? {} : { verified }) }] as HabitWeekRow[]
  const byWeek = new Map([
    ['2026-12-07', row(true)],
    ['2026-12-14', row(false)],
    ['2026-12-21', row(true, false)],
    ['2026-12-28', row(false)],
  ])
  expect(habitTallies(byWeek, new Set(byWeek.keys()), '2026-12-28')).toMatchObject([{ held: 1, judged: 2 }])
})
