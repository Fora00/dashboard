import { describe, expect, it } from 'vitest'
import type { MoneyTransaction } from '../../lib/db'
import { payeeBuckets, payeeRows, payeeYears } from './payees'

// MO23: spending by payee, on invented transactions only.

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

const rows = [
  tx('2025-11-02', 'Negozio Test 12', -1000),
  tx('2026-01-05', 'NEGOZIO TEST', -2000),
  tx('2026-01-20', 'Negozio test', -3000, 'Casa test'),
  tx('2026-03-01', 'Negozio test', -500, 'Casa test'),
  tx('2026-02-10', 'Bar test', -400),
  tx('2026-02-11', 'Bar test', 400),
]

describe('payeeRows', () => {
  it('groups one year by normalized title, the biggest first, with a series per month', () => {
    const [shop, bar] = payeeRows(rows, { year: 2026 })
    expect(shop!.key).toBe('negozio test')
    expect(shop!.name).toBe('Negozio test')
    expect(shop!.total).toBe(5500)
    expect(shop!.count).toBe(3)
    expect(shop!.categories).toEqual(['Casa test', 'Spesa test'])
    expect(shop!.series.slice(0, 3)).toEqual([5000, 0, 500])
    expect(shop!.tx.map((t) => t.date)).toEqual(['2026-03-01', '2026-01-20', '2026-01-05'])
    // A refund is not spend.
    expect(bar).toMatchObject({ total: 400, count: 1 })
  })

  it('all years: one bucket per year', () => {
    const [shop] = payeeRows(rows, 'all')
    expect(shop!.total).toBe(6500)
    expect(shop!.series).toEqual([1000, 5500])
    expect(payeeBuckets(rows, 'all')).toEqual(['2025', '2026'])
    expect(payeeYears(rows)).toEqual([2026, 2025])
  })

  it('an empty year has no payees', () => {
    expect(payeeRows(rows, { year: 2024 })).toEqual([])
  })
})
