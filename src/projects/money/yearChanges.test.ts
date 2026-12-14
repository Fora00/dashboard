import { describe, expect, it } from 'vitest'
import type { MoneyTransaction } from '../../lib/db'
import type { CategoryRow } from './moneyStats'
import { categoryChanges, dayTotals, heatScale, payeeChanges, spanTx } from './yearChanges'
import type { YearSpan } from './yearView'

// MO24: year against year and the spending calendar, on invented data only.

let seq = 0
const tx = (date: string, title: string, amount: number, category = 'Spesa test'): MoneyTransaction => ({
  id: `${date.slice(0, 7)}:${++seq}`,
  month: date.slice(0, 7),
  date,
  account: 'Conto test',
  category,
  title,
  note: '',
  amount,
  updatedAt: 1,
})
const row = (category: string, value: number) => ({ category, value }) as CategoryRow

describe('categoryChanges', () => {
  it('per category, the biggest change either way first, unchanged left out', () => {
    const c = categoryChanges(
      [row('Spesa test', 5000), row('Viaggi test', 20000), row('Casa test', 1000)],
      [row('Spesa test', 8000), row('Casa test', 1000), row('Bar test', 500)],
    )
    expect(c.map((x) => [x.category, x.diff])).toEqual([
      ['Viaggi test', 20000],
      ['Spesa test', -3000],
      ['Bar test', -500],
    ])
  })
})

describe('spanTx and payeeChanges', () => {
  const span: YearSpan = { year: 2026, from: '2026-01', to: '2026-12', inProgress: true, day: 13 }
  const all = [
    tx('2025-03-01', 'Negozio test', -1000),
    tx('2025-12-10', 'Negozio test', -500),
    tx('2025-12-20', 'Negozio test', -9999),
    tx('2026-02-01', 'Negozio test', -4000),
    tx('2026-12-05', 'Mercato test', -700),
    tx('2026-12-20', 'Mercato test', -1),
    tx('2026-04-01', 'Bar test', -300, 'Bar test'),
  ]
  it('the same span in both years, the month in progress up to the same day', () => {
    const { cur, prev } = spanTx(all, span)
    expect(cur.map((t) => t.date)).toEqual(['2026-02-01', '2026-12-05', '2026-04-01'])
    expect(prev.map((t) => t.date)).toEqual(['2025-03-01', '2025-12-10'])
  })
  it('the payees of one category that explain its change', () => {
    const { cur, prev } = spanTx(all, span)
    expect(payeeChanges(cur, prev, 'Spesa test').map((p) => [p.name, p.prev, p.cur, p.diff])).toEqual([
      ['Negozio test', 1500, 4000, 2500],
      ['Mercato test', 0, 700, 700],
    ])
  })
})

describe('dayTotals and heatScale', () => {
  it('sums the money out per day', () => {
    const d = dayTotals([tx('2026-01-01', 'A', -100), tx('2026-01-01', 'B', -50), tx('2026-01-02', 'C', 70)])
    expect([...d]).toEqual([['2026-01-01', 150]])
  })
  it('quantile levels: a huge day is the darkest without squashing the rest', () => {
    const s = heatScale([100, 200, 300, 400, 500, 600, 700, 100000])
    expect(s.bounds).toEqual([200, 400, 600])
    expect([0, 100, 250, 450, 700, 100000].map(s.level)).toEqual([0, 1, 2, 3, 4, 4])
    expect(heatScale([]).level(5)).toBe(1)
  })
})
