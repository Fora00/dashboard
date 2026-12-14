import { describe, expect, it } from 'vitest'
import type { MoneyTransaction } from '../../lib/db'
import { findUnusual, isUnusualId, unusualTxId } from './unusual'

// MO28: unusual spending, on invented transactions only.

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

// A year of groceries at ~40 € and coffees at 2 €; a gift category last used in 2025-03.
const history: MoneyTransaction[] = []
for (let m = 1; m <= 11; m++) {
  const month = `2026-${String(m).padStart(2, '0')}`
  history.push(tx(`${month}-05`, 'Negozio test', -4000), tx(`${month}-06`, 'Bar test', -200, 'Bar test'))
}
history.push(tx('2025-03-10', 'Fiori test', -3000, 'Regali test'))

describe('findUnusual', () => {
  const dec = [
    tx('2026-12-02', 'Negozio test', -15000), // 3.75× and +110 €: flagged against the payee
    tx('2026-12-03', 'Negozio test', -11000), // 2.75×: not
    tx('2026-12-04', 'Bar test', -900, 'Bar test'), // 4.5× but only +7 €: not
    tx('2026-12-05', 'Market test', -20000), // unknown payee: against the category (40 €)
    tx('2026-12-06', 'Fiori test', -2500, 'Regali test'), // back after months
    tx('2026-12-07', 'Corso test', -9000, 'Corsi test'), // never seen
  ]
  const flags = findUnusual([...history, ...dec], '2026-12')

  it('transactions far above the usual of their payee, else of their category', () => {
    const txs = flags.filter((f) => f.kind === 'tx')
    expect(txs.map((f) => [f.tx.title, f.basis, f.usual])).toEqual([
      ['Market test', 'category', 4000],
      ['Negozio test', 'payee', 4000],
    ])
  })

  it('categories new or back after the quiet months', () => {
    const cats = flags.filter((f) => f.kind === 'category')
    expect(cats.map((f) => [f.category, f.status, f.lastSeen])).toEqual([
      ['Corsi test', 'nuova', null],
      ['Regali test', 'tornata', '2025-03'],
    ])
  })

  it('no category flags when the transactions do not reach back before the quiet window', () => {
    const recent = findUnusual([tx('2026-11-01', 'A', -100), tx('2026-12-01', 'B', -100, 'Nuova test')], '2026-12')
    expect(recent).toEqual([])
  })

  it('stable ids that pass the check', () => {
    expect(unusualTxId(dec[0]!)).toBe('tx:2026-12-02:-15000:negozio test')
    expect(flags.every((f) => isUnusualId(f.id))).toBe(true)
    expect(isUnusualId('other')).toBe(false)
  })
})
