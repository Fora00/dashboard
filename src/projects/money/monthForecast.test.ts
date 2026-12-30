import { describe, expect, it } from 'vitest'
import type { MoneyKind, MoneyTransaction } from '../../lib/db'
import { enteredLater, forecastShown, monthForecast, roughEuro } from './monthForecast'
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
    month: '2026-12',
    asOf: '2026-12-10',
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
  it('the usual rest: the median after the data’s day, no recurring, no one-off', () => {
    expect(f.restMonths).toBe(2)
    expect(f.usualRest).toBe(15000)
  })
  it('spend, income (the usual when more) and kept at the end', () => {
    expect(f.spendEnd).toBe(30000 + 61000 + 15000)
    expect(f.incomeUsual).toBe(200000)
    expect(f.keptEnd).toBe(200000 - 106000)
  })
})

describe('the usual rest', () => {
  // On the 5th and the 20th of each of the six months: 100 € and 40 €; in October a 3.000 € payment too.
  const spend = ['06', '07', '08', '09', '10', '11']
    .flatMap((m) => [tx(`2026-${m}-05`, 'Negozio test', -10000), tx(`2026-${m}-20`, 'Negozio test', -4000)])
    .concat(tx('2026-10-28', 'Mobile test', -300000))
  it.each([
    ['one big payment does not move it', '2026-12-10', '2026-12', 10, 4000],
    ['data older than today: the days since are still to come', '2026-12-03', '2026-12', 3, 14000],
    ['data from last month: the whole month is to come', '2026-11-28', '2026-12', 0, 14000],
  ])('%s', (_name, asOf, month, day, rest) => {
    const f = monthForecast({
      month,
      asOf,
      spent: 0,
      incomeSoFar: 0,
      pastIncome: [],
      spend,
      recurring: [],
      kinds: new Map(),
    })
    expect([f.day, f.daysLeft, f.usualRest]).toEqual([day, 31 - day, rest])
  })
})

it.each([
  ['2026-12-25', true],
  ['2026-12-26', false],
  ['2027-02-22', true],
  ['2027-02-23', false],
])('forecast shown on %s: %s (none in the last five days)', (today, want) => {
  expect(forecastShown(today)).toBe(want)
})

it.each([
  [123456, 125000],
  [-7600, -10000],
  [-1000, 0],
])('roughEuro %i → %i', (cents, want) => {
  expect(roughEuro(cents)).toBe(want)
})

it('a recurring payment already entered for a later day this month is not due again', () => {
  const entered = enteredLater(
    [
      tx('2026-12-20', 'Affitto test 12/2026', -60000),
      tx('2026-12-05', 'Palestra test', -4000), // already paid: the detector knows it
      tx('2027-01-20', 'Streaming test', -1000), // next month's
      tx('2026-12-22', 'Rimborso test', 2000), // money in
    ],
    '2026-12',
    '2026-12-10',
  )
  expect([...entered]).toEqual(['affitto test'])
  const f = monthForecast({
    month: '2026-12',
    asOf: '2026-12-10',
    spent: 64000,
    incomeSoFar: 0,
    pastIncome: [],
    spend: [],
    recurring: [rec('affitto test', '2026-12-20', 60000), rec('streaming test', '2026-12-25', 1000)],
    kinds: new Map(),
    entered,
  })
  expect(f.due.map((d) => d.key)).toEqual(['streaming test'])
  expect(f.spendEnd).toBe(65000)
})
