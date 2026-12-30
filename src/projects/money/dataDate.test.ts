import { describe, expect, it } from 'vitest'
import { coveredDays, dataDate, dataLabel } from './dataDate'

// RV12: how far the data goes. Invented rows.

const at = (y: number, m: number, d: number) => ({ updatedAt: new Date(y, m - 1, d, 9).getTime() })
const tx = (...dates: string[]) => dates.map((date) => ({ date }))
const TODAY = '2026-12-20'

describe('dataDate', () => {
  it.each([
    ['the newest transaction', tx('2026-12-10', '2026-12-14'), [], '2026-12-14'],
    ['a scheduled one does not count', tx('2026-12-14', '2026-12-28', '2027-02-01'), [], '2026-12-14'],
    ['days without spending: the later import day wins', tx('2026-12-10'), [at(2026, 12, 13)], '2026-12-13'],
    ['an import written before the newest transaction', tx('2026-12-14'), [at(2026, 12, 2)], '2026-12-14'],
    ['never after today (another device’s clock)', tx('2026-12-10'), [at(2027, 1, 5)], TODAY],
    ['no data', [], [], null],
    ['only scheduled transactions', tx('2027-02-01'), [], null],
  ])('%s', (_name, t, rows, want) => {
    expect(dataDate(t, rows, TODAY)).toBe(want)
  })
})

it.each([
  ['2026-12-14', '2026-12', { covered: 14, days: 31 }],
  ['2026-12-30', '2027-01', { covered: 0, days: 31 }],
  ['2026-12-14', '2026-02', { covered: 28, days: 28 }],
])('coveredDays: data at %s, month %s', (asOf, month, want) => {
  expect(coveredDays(asOf, month)).toEqual(want)
})

it('the year shows only when it is not this one', () => {
  expect(dataLabel('2026-12-14', TODAY)).toBe('dati al 14 dic')
  expect(dataLabel('2026-12-28', '2027-01-03')).toBe('dati al 28 dic 2026')
})
