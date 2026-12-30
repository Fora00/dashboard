import { beforeEach, describe, expect, it } from 'vitest'
import type { MoneyTotal, MoneyTransaction } from '../../lib/db'
import { db, resetDb } from '../../test/fakeDb'
import { budgetSummary, moneyStatus, oftenPaid } from './budgetAlerts'
import { readMoneyStatus } from './moneyStatus'

// Soldi (MO12, RV12): the month's budgets in short, for /soldi and Life. Invented categories and figures.

const T = (month: string, category: string, amount: number, budget: number | null, extra: Partial<MoneyTotal> = {}) =>
  ({ id: `${month}:${category}`, month, category, kind: 'spend', amount, budget, updatedAt: 1, ...extra }) as MoneyTotal
let n = 0
const X = (date: string, category: string, amount = -500): MoneyTransaction => ({
  id: `${date.slice(0, 7)}:${++n}`,
  month: date.slice(0, 7),
  date,
  account: 'Conto test',
  category,
  title: 'Prova',
  note: '',
  amount,
  updatedAt: 1,
})
/** `count` payments of `category` in each month. */
const paid = (category: string, months: string[], count: number) =>
  months.flatMap((m) => Array.from({ length: count }, (_, i) => X(`${m}-0${i + 1}`, category)))
const PAST = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10']

describe('oftenPaid: the pace needs two payments a month, as a median', () => {
  it.each([
    ['several times every month', paid('Bar', PAST, 3), true],
    ['a bill once a month', paid('Bar', PAST, 1), false],
    ['one busy month among empty ones', [...paid('Altro', PAST, 1), ...paid('Bar', ['2026-10'], 8)], false],
    ['months never imported are unknown, not empty', paid('Bar', ['2026-09', '2026-10'], 2), true],
    ['only payments older than six months', [...paid('Altro', PAST, 1), ...paid('Bar', ['2026-03'], 9)], false],
    ['this month does not count', [...paid('Altro', PAST, 1), ...paid('Bar', ['2026-11'], 9)], false],
    ['money coming in is not a payment', PAST.flatMap((m) => [X(`${m}-01`, 'Bar', 900), X(`${m}-02`, 'Bar')]), false],
    ['no transactions', [], false],
  ])('%s', (_name, tx, want) => {
    expect(oftenPaid(tx, '2026-11').has('Bar')).toBe(want)
  })
})

describe('moneyStatus', () => {
  const past = [...paid('Bar', PAST, 3), ...paid('Palestra', PAST, 1)]
  const totals = [
    T('2026-11', 'Cibo', -40000, -30000), // over
    T('2026-11', 'Bar', -5000, -12000), // 50 > 120 × 10/30 = 40, paid often: too fast
    T('2026-11', 'Palestra', -5000, -12000), // as fast, but one payment a month: a bill
    T('2026-11', 'Paga', 200000, 100000, { kind: 'income' }),
    T('2026-11', 'Senza', -99999, null),
  ]
  // The data stops on the 10th, it is looked at on the 20th.
  const tx = [...past, X('2026-11-10', 'Bar')]
  const read = (over: Partial<Parameters<typeof moneyStatus>[0]>) =>
    moneyStatus({ totals, tx, rules: [], choices: [], today: '2026-11-20', ...over })

  it('over first, then too fast at the data’s day, only for categories paid often', () => {
    const s = read({})
    expect(s.asOf).toBe('2026-11-10')
    expect(s.alerts.map((a) => [a.category, a.state])).toEqual([
      ['Cibo', 'over'],
      ['Bar', 'fast'],
    ])
    expect(s.alerts[1]).toMatchObject({ day: 10, days: 30, allowed: 4000 })
    expect(budgetSummary(s, '2026-11-20')).toEqual({
      text: '▲ 1 oltre · ⏩ 1 troppo veloce',
      date: 'dati al 10 nov',
    })
  })

  const dec = [T('2026-12', 'Cibo', -100, -30000)]
  const jan = [T('2027-01', 'Cibo', -100, null)]
  const rule = { id: 'r', category: 'Cibo', monthly: 30000, from: '2026-12', to: null, updatedAt: 1 }
  it.each([
    ['no budgets after a month that had them', { totals: [...dec, ...jan] }, '2026-12'],
    ['a dashboard budget covers the month', { totals: [...dec, ...jan], rules: [rule] }, null],
    ['the month has no rows yet: not known', { totals: dec }, null],
    ['never had budgets', { totals: jan }, null],
    ['budgets as usual', { totals: [...dec, T('2027-01', 'Cibo', -100, -30000)] }, null],
    [
      'an income target is not a budget',
      { totals: [...dec, T('2027-01', 'Paga', 1, 5, { kind: 'income' })] },
      '2026-12',
    ],
  ])('budgets missing: %s', (_name, over, want) => {
    const s = read({ ...over, today: '2027-01-20' })
    expect(s.lastBudgeted).toBe(want)
    expect(budgetSummary(s, '2027-01-20')?.text ?? null).toBe(want ? 'nessun budget a gen 2027' : null)
  })
})

describe('readMoneyStatus', () => {
  beforeEach(resetDb)
  it('reads the device: past months for the pace, scheduled ones ignored', async () => {
    await db.moneyTotals.bulkPut([T('2026-11', 'Bar', -5000, -12000), T('2027-02', 'Bar', -1, -1)])
    await db.moneyTransactions.bulkPut([...paid('Bar', PAST, 3), X('2026-11-10', 'Bar'), X('2027-02-01', 'Bar')])
    const s = await readMoneyStatus('2026-11-20')
    expect([s.asOf, s.alerts.map((a) => a.category)]).toEqual(['2026-11-10', ['Bar']])
  })
  it('an empty device says nothing', async () => {
    expect(await readMoneyStatus('2026-11-20')).toEqual({
      month: '2026-11',
      asOf: null,
      alerts: [],
      lastBudgeted: null,
    })
  })
})
