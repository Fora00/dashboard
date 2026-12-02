import { describe, expect, it } from 'vitest'
import type { Habit, HabitDayState, MoneyBudget, MoneyTotal } from '../../lib/db'
import { evidenceLine, latestEvidence, measuredHit, withMoney } from './habitMeasure'
import { euros, moneyCatsText, moneyEvidence, moneyEvidenceLine, moneySnapshot, STALE_DAYS } from './habitMoney'
import { buildRecap, recapPeriod } from './habitRecapData'
import { shiftDayKey } from './habitStats'

// Placeholder categories and amounts only (no real data).
const at = (day: string) => new Date(`${day}T10:00:00`).getTime()
const total = (month: string, category: string, amount: number, budget: number | null, day: string): MoneyTotal => ({
  id: `${month}:${category}`,
  month,
  category,
  kind: 'spend',
  amount,
  budget,
  updatedAt: at(day),
})

// November 2026 has 30 days; 2026-11-16 is a Monday, its Sunday the 22nd.
const MONDAY = '2026-11-16'
const SUNDAY = '2026-11-22'
const TOTALS = [
  total('2026-11', 'Category A', -40_000, -60_000, '2026-11-20'), // €400 spent, €600 budget
  total('2026-11', 'Category B', -5_000, null, '2026-11-20'), // €50, no budget
  total('2026-10', 'Category C', -1_000, null, '2026-10-31'),
]
const snap = moneySnapshot(TOTALS)

describe('moneyEvidence', () => {
  it('pro-rates each limit to the day of the import and lists the categories over', () => {
    const e = moneyEvidence(
      [
        { category: 'category a', monthly: null }, // budget €600: 20/30 -> €400 allowed
        { category: 'Category B', monthly: 3_000 }, // €30: 20/30 -> €20 allowed, €50 spent
      ],
      snap,
      MONDAY,
      SUNDAY,
    )!
    expect(e).toMatchObject({ kind: 'money', month: '2026-11', asOf: '2026-11-20', day: 20, days: 30, verified: 1 })
    expect(e.cats[0]).toMatchObject({ category: 'category a', limit: 60_000, from: 'budget', allowed: 40_000, over: 0 })
    expect(e.cats[1]).toMatchObject({ limit: 3_000, from: 'habit', spent: 5_000, allowed: 2_000, over: 3_000 })
    expect(moneyEvidenceLine(e)).toBe('sforato al 20/11: Category B +€30')
    expect(evidenceLine(e)).toBe('sforato al 20/11: Category B +€30')
  })

  it('a category with no row this month but seen in Soldi spent 0; one never seen is no evidence', () => {
    const e = moneyEvidence(
      [
        { category: 'Category C', monthly: 10_000 },
        { category: 'Category Z', monthly: 10_000 },
      ],
      snap,
      MONDAY,
      SUNDAY,
    )!
    expect(e.cats[0]).toMatchObject({ spent: 0, over: 0 })
    expect(e.cats[1]).toMatchObject({ spent: null })
    expect(e.missing).toEqual(['Category Z'])
    expect(e.verified).toBe(0)
    expect(moneyEvidenceLine(e)).toBe('spese ok al 20/11')
  })

  it('"budget" with no Soldi budget is no evidence; nothing usable = unverified', () => {
    expect(moneyEvidence([{ category: 'Category B', monthly: null }], snap, MONDAY, SUNDAY)).toBeNull()
  })

  it('no data for the month, or an import older than STALE_DAYS, is unverified', () => {
    const limits = [{ category: 'Category A', monthly: 50_000 }]
    expect(moneyEvidence(limits, snap, '2026-11-30', '2026-12-06')).toBeNull() // Sunday in December: no rows
    const old = moneySnapshot([total('2026-11', 'Category A', -100, null, '2026-11-10')])
    expect(moneyEvidence(limits, old, MONDAY, SUNDAY)).toBeNull() // 12 days before the Sunday
    expect(STALE_DAYS).toBe(7)
    const edge = moneySnapshot([total('2026-11', 'Category A', -100, null, '2026-11-15')])
    expect(moneyEvidence(limits, edge, MONDAY, SUNDAY)).not.toBeNull() // exactly 7 days
    expect(moneyEvidence(limits, undefined, MONDAY, SUNDAY)).toBeNull()
  })

  it('mid-week, freshness is measured from today', () => {
    const limits = [{ category: 'Category A', monthly: 50_000 }]
    const s = moneySnapshot([total('2026-11', 'Category A', -100, null, '2026-11-10')])
    expect(moneyEvidence(limits, s, MONDAY, '2026-11-17')).not.toBeNull()
  })

  it('an import after the month ends pro-rates to the whole month', () => {
    const s = moneySnapshot([total('2026-11', 'Category A', -50_000, null, '2026-12-01')])
    const e = moneyEvidence([{ category: 'Category A', monthly: 50_000 }], s, MONDAY, '2026-12-01')!
    expect(e).toMatchObject({ asOf: '2026-11-30', day: 30, verified: 0 })
    expect(e.cats[0]).toMatchObject({ allowed: 50_000, over: 0 })
  })

  it('dashboard budget rules count as the Soldi budget', () => {
    const rule: MoneyBudget = {
      id: 'r',
      category: 'Category B',
      monthly: 6_000,
      from: '2026-01',
      to: null,
      updatedAt: 1,
    }
    const e = moneyEvidence([{ category: 'Category B', monthly: null }], moneySnapshot(TOTALS, [rule]), MONDAY, SUNDAY)!
    expect(e.cats[0]).toMatchObject({ limit: 6_000, from: 'budget', allowed: 4_000, over: 1_000 })
  })
})

describe('money text', () => {
  it('euros drops whole cents', () => {
    expect(euros(6_200)).toBe('€62')
    expect(euros(6_250)).toBe('€62.50')
    expect(euros(-100)).toBe('-€1')
  })
  it('export text like the app-limits lines', () => {
    const e = moneyEvidence(
      [
        { category: 'Category A', monthly: null },
        { category: 'Category B', monthly: 3_000 },
        { category: 'Category Z', monthly: 1_000 },
      ],
      snap,
      MONDAY,
      SUNDAY,
    )!
    expect(moneyCatsText(e)).toBe(
      'Category A €400 vs €400 allowed (20/30 of €600 budget); Category B €50 vs €20 allowed (20/30 of €30): +€30 over; Category Z not in Soldi (no evidence)',
    )
    expect(moneyCatsText(e, true)).toBe('Category B €50 vs €20 allowed (20/30 of €30): +€30 over')
  })
})

describe('verdict', () => {
  const ev = (verified: number) => ({
    kind: 'money' as const,
    month: '2026-11',
    asOf: '2026-11-20',
    day: 20,
    days: 30,
    verified,
    cats: [],
    missing: [],
    overPct: verified ? 30 : 0,
  })
  it('hit only when every category is within and the ticks are within their grace', () => {
    expect(measuredHit(true, 0, ev(0), 0)).toBe(true)
    expect(measuredHit(true, 3, ev(1), 5)).toBe(false) // a category over is a miss, grace or not
    expect(measuredHit(false, 2, ev(0), 0)).toBe(false) // manual ticks still count
    expect(measuredHit(true, 0, null, 0)).toBeNull() // stale = unverified
    // HB1c: a Minimo of +X% holds a week whose worst category is at most X% over its share.
    expect(measuredHit(true, 0, ev(1), 0, 30)).toBe(true)
    expect(measuredHit(true, 0, ev(1), 0, 20)).toBe(false)
  })
})

const habit = (over: Partial<Habit> = {}): Habit => ({
  id: 'h',
  name: 'Habit test money',
  emoji: '💶',
  createdAt: at('2026-11-01'),
  direction: 'avoid',
  measure: 'money',
  measureMoney: [{ category: 'Category B', monthly: 3_000 }],
  ...over,
})

function kept(from: string, to: string): Map<string, HabitDayState> {
  const out = new Map<string, HabitDayState>()
  for (let d = from; d <= to; d = shiftDayKey(d, 1)) out.set(d, 'done')
  return out
}

describe('recap', () => {
  const apps = withMoney(new Map(), snap)
  it('the week recap judges a money habit on Soldi', () => {
    const [row] = buildRecap(
      [habit()],
      new Map([['h', kept('2026-11-01', SUNDAY)]]),
      new Map(),
      recapPeriod('week', MONDAY),
      SUNDAY,
      undefined,
      undefined,
      apps,
    )
    expect(row!.hit).toBe(false)
    expect(row!.measured).toMatchObject({ kind: 'money', limits: [{ category: 'Category B', monthly: 3_000 }] })
    expect(row!.measured!.weeks[0]!.evidence).toMatchObject({ kind: 'money', verified: 1 })
  })

  it('without the Soldi snapshot every week is unverified, not missed', () => {
    const [row] = buildRecap(
      [habit()],
      new Map([['h', kept('2026-11-01', SUNDAY)]]),
      new Map(),
      recapPeriod('week', MONDAY),
      SUNDAY,
      undefined,
      undefined,
      new Map(),
    )
    expect(row!.hit).toBeNull()
    expect(row!.measured!.unverifiedWeeks).toBe(1)
  })

  it('latestEvidence reads the money snapshot for the tile', () => {
    const got = latestEvidence(habit(), apps, MONDAY, shiftDayKey(MONDAY, -7), SUNDAY)
    expect(got?.week).toBe(MONDAY)
    expect(got?.evidence.kind).toBe('money')
  })
})
