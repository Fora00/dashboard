import { describe, expect, it } from 'vitest'
import type { MoneyKind, MoneyTransaction } from '../../lib/db'
import { monthForecast } from './monthForecast'
import type { Recurring } from './recurring'

// MO27: the month-end forecast, on invented data only.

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
const rec = (key: string, next: string, amount: number, status: Recurring['status'] = 'attivo') =>
  ({ key, name: key, next, amount, status }) as Recurring

describe('monthForecast', () => {
  const spend = [
    // Past months: after the 10th, groceries 100 € in Nov, 200 € in Oct; the subscription and a trip left out.
    tx('2026-11-05', 'Negozio test', -5000),
    tx('2026-11-20', 'Negozio test', -10000),
    tx('2026-11-25', 'Streaming test', -1000),
    tx('2026-10-28', 'Negozio test', -20000),
    tx('2026-10-15', 'Volo test', -50000, 'Viaggi test'),
    // Too old (7 months before).
    tx('2026-05-20', 'Negozio test', -99999),
  ]
  const kinds = new Map<string, MoneyKind>([['Viaggi test', 'oneoff']])
  const f = monthForecast({
    today: '2026-12-10',
    spent: 30000,
    incomeSoFar: 0,
    pastIncome: [200000, 210000, 190000],
    spend,
    recurring: [
      rec('streaming test', '2026-12-25', 1000),
      rec('assicurazione test', '2027-03-10', 30000),
      rec('palestra test', '2026-12-01', 4000, 'sparito'),
      rec('affitto test', '2026-12-05', 60000),
    ],
    kinds,
  })
  it('the recurring still due this month, gone ones left out', () => {
    expect(f.due.map((d) => d.key)).toEqual(['affitto test', 'streaming test'])
    expect(f.dueTotal).toBe(61000)
  })
  it('the usual rest: the mean after today’s day, no recurring, no one-off', () => {
    expect(f.restMonths).toBe(2)
    expect(f.usualRest).toBe(15000)
    expect(f.daysLeft).toBe(21)
  })
  it('spend, income (the usual when more) and kept at the end', () => {
    expect(f.spendEnd).toBe(30000 + 61000 + 15000)
    expect(f.incomeUsual).toBe(200000)
    expect(f.incomeEnd).toBe(200000)
    expect(f.keptEnd).toBe(200000 - 106000)
  })
})
