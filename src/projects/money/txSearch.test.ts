import { describe, expect, it } from 'vitest'
import type { MoneyTransaction } from '../../lib/db'
import { foldText, searchTx } from './txSearch'

// MO26: transaction search, on invented transactions only.

let seq = 0
const tx = (date: string, title: string, amount: number, note = '', category = 'Regali test'): MoneyTransaction => ({
  id: `${date.slice(0, 7)}:${++seq}`,
  month: date.slice(0, 7),
  date,
  account: 'Conto test',
  category,
  title,
  note,
  amount,
  updatedAt: 1,
})

const rows = [
  tx('2025-05-01', 'Libro per Niccolò', -2000),
  tx('2026-02-01', 'Cena', -5000, 'compleanno NICCOLO'),
  tx('2026-03-01', 'Regalo da Niccolò', 3000),
  tx('2026-04-01', 'Spesa', -1000, '', 'Spesa test'),
]

describe('searchTx', () => {
  it('folds accents and case', () => {
    expect(foldText('  Niccolò  CAFFÈ ')).toBe('niccolo caffe')
  })
  it('every word over title, note, category, account; newest first; totals per year', () => {
    const r = searchTx(rows, 'niccolo')!
    expect(r.list.map((t) => t.date)).toEqual(['2026-03-01', '2026-02-01', '2025-05-01'])
    expect(r.total).toBe(-4000)
    expect(r.years).toEqual([
      { year: 2026, count: 2, total: -2000 },
      { year: 2025, count: 1, total: -2000 },
    ])
    expect(searchTx(rows, 'niccolo cena')!.list).toHaveLength(1)
    expect(searchTx(rows, 'regali')!.list).toHaveLength(3)
  })
  it('too short: no search', () => {
    expect(searchTx(rows, ' n ')).toBeNull()
  })
})
