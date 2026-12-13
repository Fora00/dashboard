import { describe, expect, it } from 'vitest'
import type { MoneyKind, MoneyTransaction } from '../../lib/db'
import type { Group } from './moneyGroups'
import type { Line } from './moneyStats'
import {
  kindIndex,
  navYears,
  needWantBars,
  spanLines,
  topSpend,
  txAsLines,
  yearBudgets,
  yearComparison,
  yearSpan,
} from './yearView'
import { totalsOf } from './moneyStats'

// Soldi year view (MO21): span, same-span comparison (the month in progress
// counted to the same day from the transactions), biggest spends, month bars,
// year budgets. Invented categories and figures only.

const line = (
  month: string,
  category: string,
  kind: MoneyKind,
  amount: number,
  budget: number | null = null,
): Line => ({
  month,
  category,
  kind,
  amount,
  budget,
})

let n = 0
const tx = (date: string, category: string, amount: number, title = 'Negozio test'): MoneyTransaction => ({
  id: `${date.slice(0, 7)}:${n++}`,
  month: date.slice(0, 7),
  date,
  account: 'Conto test',
  category,
  title,
  note: '',
  amount,
  updatedAt: 1,
})

const NOW = new Date(2026, 11, 13, 12) // 13 Dec 2026

describe('navYears and yearSpan', () => {
  it('lists the years of the navigation months', () => {
    expect(navYears(['2024-11', '2024-12', '2025-01', '2026-03'])).toEqual([2024, 2025, 2026])
  })

  it('a past year is whole', () => {
    expect(yearSpan(2025, ['2025-01', '2026-12'], NOW)).toEqual({
      year: 2025,
      from: '2025-01',
      to: '2025-12',
      inProgress: false,
      day: null,
    })
  })

  it('the year in progress runs to the calendar month with the day when it has data', () => {
    expect(yearSpan(2026, ['2026-01', '2026-12'], NOW)).toMatchObject({ to: '2026-12', inProgress: true, day: 13 })
  })

  it('the year in progress ends on its newest month with data, whole, when this month has none yet', () => {
    expect(yearSpan(2026, ['2026-01', '2026-10', '2026-11'], NOW)).toMatchObject({ to: '2026-11', day: null })
  })
})

describe('year totals and the same span of the year before', () => {
  const lines = [
    // 2025: Jan..Dec
    ...Array.from({ length: 12 }, (_, k) => {
      const m = `2025-${String(k + 1).padStart(2, '0')}`
      return [line(m, 'Stipendio test', 'income', 200000), line(m, 'Spesa test', 'auto', -30000)]
    }).flat(),
    line('2025-12', 'Prestito test', 'pass', -50000),
    // 2026: Jan, Feb, Dec
    line('2026-01', 'Stipendio test', 'income', 210000),
    line('2026-01', 'Spesa test', 'auto', -20000),
    line('2026-02', 'Stipendio test', 'income', 210000),
    line('2026-12', 'Stipendio test', 'income', 210000),
    line('2026-12', 'Spesa test', 'auto', -10000),
  ]
  const span2026 = yearSpan(2026, ['2026-01', '2026-12'], NOW)

  it('totals the span only', () => {
    const t = totalsOf(spanLines(lines, span2026.from, span2026.to))
    expect(t.income).toBe(630000)
    expect(t.spend).toBe(30000)
  })

  it('a past year against the whole year before; no data before → null', () => {
    const c = yearComparison(lines, [], yearSpan(2026, ['2026-11'], new Date(2027, 5, 1)))
    expect(c).toMatchObject({ year: 2025, covered: 12, length: 12, partial: null })
    expect(c!.totals.income).toBe(2400000)
    expect(yearComparison(lines, [], yearSpan(2025, [], NOW))).toBeNull()
  })

  it('the month in progress a year before counts only its transactions up to the same day', () => {
    const prevTx = [
      tx('2025-12-02', 'Stipendio test', 200000),
      tx('2025-12-05', 'Spesa test', -4000),
      tx('2025-12-13', 'Spesa test', -1000),
      // After the 13th: left out.
      tx('2025-12-20', 'Spesa test', -25000),
      // A loan stays a loan (kind from the totals row), never spend.
      tx('2025-12-10', 'Prestito test', -50000),
    ]
    const c = yearComparison(lines, prevTx, span2026)!
    expect(c.partial).toEqual({ month: '2025-12', day: 13, source: 'tx' })
    expect(c.covered).toBe(12)
    // 11 whole months + 2000 € on the 2nd.
    expect(c.totals.income).toBe(11 * 200000 + 200000)
    expect(c.totals.spend).toBe(11 * 30000 + 5000)
    expect(c.totals.pass).toBe(-50000)
  })

  it('without transactions for that month, the whole month counts and says so', () => {
    const c = yearComparison(lines, [], span2026)!
    expect(c.partial).toEqual({ month: '2025-12', day: 13, source: 'whole' })
    expect(c.totals.spend).toBe(12 * 30000)
  })

  it('reads transactions as lines with the kind of the month row, else the newest, else auto', () => {
    const kinds = kindIndex(lines)
    const ls = txAsLines(
      [tx('2025-12-01', 'Spesa test', -100), tx('2025-12-01', 'Nuova test', -200), tx('2025-11-01', 'Spesa test', -1)],
      '2025-12',
      31,
      lines,
      kinds,
    )
    expect(ls).toEqual([line('2025-12', 'Spesa test', 'auto', -100), line('2025-12', 'Nuova test', 'auto', -200)])
    expect(kinds.get('Prestito test')).toBe('pass')
  })
})

describe('topSpend', () => {
  const groups = new Map<string, Group>([
    ['Affitto test', { macro: 'Casa test', uber: 'need' }],
    ['Rata test', { macro: 'Prestiti', uber: 'debiti' }],
    ['Sistemazione test', { macro: 'Gestioni test', uber: 'gestioni' }],
  ])
  const kinds = new Map<string, MoneyKind>([['Prestito senza mappa', 'pass']])
  const rows = [
    tx('2026-01-01', 'Affitto test', -70000, 'Affitto'),
    tx('2026-02-01', 'Affitto test', -70000, 'Affitto'),
    tx('2026-03-01', 'Rata test', -90000),
    tx('2026-03-02', 'Sistemazione test', -95000),
    tx('2026-03-03', 'Gestione', -99000),
    tx('2026-03-04', 'Prestito senza mappa', -98000),
    tx('2026-04-01', 'Spesa test', 50000), // a refund, money in
    tx('2025-12-31', 'Spesa test', -500000), // another year
    tx('2026-12-20', 'Spesa test', -400000), // after today
    ...Array.from({ length: 12 }, (_, k) =>
      tx(`2026-05-${String(k + 1).padStart(2, '0')}`, 'Spesa test', -1000 * (k + 1)),
    ),
  ]

  it('keeps the 10 biggest money-out rows of the year, rent in, debts and Gestione out', () => {
    const top = topSpend(rows, 2026, groups, kinds, 10, '2026-12-13')
    expect(top).toHaveLength(10)
    expect(top.slice(0, 2).map((t) => t.date)).toEqual(['2026-01-01', '2026-02-01'])
    expect(top[2]!.amount).toBe(-12000)
    expect(top.every((t) => t.amount < 0 && t.date.startsWith('2026-') && t.date <= '2026-12-13')).toBe(true)
    expect(
      top.some((t) => ['Rata test', 'Sistemazione test', 'Gestione', 'Prestito senza mappa'].includes(t.category)),
    ).toBe(false)
  })

  it('a past year has no date limit', () => {
    expect(topSpend(rows, 2026, groups, kinds, 1)[0]!.date).toBe('2026-12-20')
  })
})

describe('needWantBars', () => {
  it('splits each month into Need, Want and neither, one-offs when asked', () => {
    const groups = new Map<string, Group>([
      ['Affitto test', { macro: 'Casa test', uber: 'need' }],
      ['Giochi test', { macro: 'Svago test', uber: 'want' }],
    ])
    const lines = [
      line('2026-01', 'Stipendio test', 'income', 200000),
      line('2026-01', 'Affitto test', 'auto', -60000),
      line('2026-01', 'Giochi test', 'auto', -5000),
      line('2026-01', 'Nuova test', 'auto', -1000),
      line('2026-01', 'Viaggio test', 'oneoff', -80000),
    ]
    const [jan, feb] = needWantBars(lines, groups, ['2026-01', '2026-02'], true)
    expect(jan).toEqual({
      month: '2026-01',
      need: 60000,
      want: 5000,
      none: 1000,
      one: 80000,
      income: 200000,
      data: true,
    })
    expect(feb).toMatchObject({ need: 0, data: false })
    expect(needWantBars(lines, groups, ['2026-01'], false)[0]!.one).toBe(0)
  })
})

describe('yearBudgets', () => {
  const lines = [
    // Spesa: budget all year, under.
    line('2026-01', 'Spesa test', 'auto', -25000, -30000),
    line('2026-02', 'Spesa test', 'auto', -28000, -30000),
    // Palestra: budget only from February; January's spend does not count.
    line('2026-01', 'Palestra test', 'auto', -90000, null),
    line('2026-02', 'Palestra test', 'auto', -6000, -5000),
    // Out: income budget, loan, Gestione, a category with no budget.
    line('2026-01', 'Stipendio test', 'income', 200000, 200000),
    line('2026-01', 'Prestito test', 'pass', -1000, -1000),
    line('2026-01', 'Gestione', 'auto', -1000, -1000),
    line('2026-01', 'Libri test', 'auto', -1000, null),
    // Outside the span (a later month of the year in progress).
    line('2026-03', 'Spesa test', 'auto', -99000, -30000),
  ]

  it('spent in the budget months against the sum of the budgets, by share used', () => {
    const rows = yearBudgets(lines, '2026-01', '2026-02')
    expect(rows.map((r) => r.category)).toEqual(['Palestra test', 'Spesa test'])
    expect(rows[0]).toMatchObject({
      spent: 6000,
      budget: 5000,
      over: 1000,
      budgetMonths: ['2026-02'],
      rowMonths: 2,
    })
    expect(rows[0]!.used).toBeCloseTo(1.2)
    expect(rows[1]).toMatchObject({ spent: 53000, budget: 60000, over: 0, budgetMonths: ['2026-01', '2026-02'] })
  })

  it('the year in progress sums budgets only up to the span end', () => {
    expect(yearBudgets(lines, '2026-01', '2026-03').find((r) => r.category === 'Spesa test')!.budget).toBe(90000)
  })
})
