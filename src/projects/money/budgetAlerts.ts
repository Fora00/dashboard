import type { MoneyBudget, MoneyBudgetChoice, MoneyTotal, MoneyTransaction } from '../../lib/db'
import { coveredDays, dataDate, dataLabel } from './dataDate'
import { applyBudgets, type BudgetLine } from './moneyBudgets'
import { addMonths, monthLabel } from './moneyPeriod'
import { median } from './moneyStats'

// Soldi (MO12): this month's budgets in short: how old the data is, which categories went over or too fast, and
// whether the month has no budgets at all. For the month view and Life (readMoneyStatus.ts). Pure, all in cents.
//
// Rule (owner, 2026-11-26: "al ritmo del mese"): a category with a budget this
// month alerts when it is already over, or when it spent more than its budget
// × days passed / days in the month. Days passed are counted at the data's
// date (dataDate.ts), not today: comparing a week-old total with today's pace
// would hide fast months. Only money going out counts.
// RV12: the pace only means something for a category paid several times a month (a bill is "too fast" the day it
// is paid): PACE_MIN_PAYMENTS or more, as the median of the last PACE_MONTHS months. Without transactions that is
// unknown, so there is no pace alert. "Over" always counts.

export const PACE_MONTHS = 6
export const PACE_MIN_PAYMENTS = 2

export interface BudgetAlert {
  category: string
  spent: number
  budget: number
  state: 'over' | 'fast'
  /** Budget × day / days: what the pace allowed by the data's date. */
  allowed: number
  /** Day of the month the data is from, and the month's length. */
  day: number
  days: number
}

/** The categories usually paid at least PACE_MIN_PAYMENTS times a month, from the PACE_MONTHS before `month`.
 *  Only months with transactions count: one never imported is unknown, not empty. */
export function oftenPaid(tx: readonly MoneyTransaction[], month: string): Set<string> {
  const from = addMonths(month, -PACE_MONTHS)
  const months = new Set<string>()
  const per = new Map<string, Map<string, number>>()
  for (const t of tx) {
    if (t.month < from || t.month >= month) continue
    months.add(t.month)
    if (t.amount >= 0) continue
    const counts = per.get(t.category) ?? new Map<string, number>()
    counts.set(t.month, (counts.get(t.month) ?? 0) + 1)
    per.set(t.category, counts)
  }
  return new Set(
    [...per]
      .filter(([, counts]) => median([...months].map((m) => counts.get(m) ?? 0)) >= PACE_MIN_PAYMENTS)
      .map(([category]) => category),
  )
}

/** A line that limits money going out. */
const isLimit = (l: BudgetLine) => l.budget !== null && l.budget < 0 && l.kind !== 'income' && l.kind !== 'pass'

/** Alerts of `month` from its lines with the effective budgets: over-budget first, then by how far past the pace. */
export function budgetAlerts(
  lines: readonly BudgetLine[],
  month: string,
  asOf: string,
  often: ReadonlySet<string>,
): BudgetAlert[] {
  const { covered, days } = coveredDays(asOf, month)
  // Data from before this month started (only scheduled rows) counts as day 1.
  const day = Math.max(1, covered)
  const out: BudgetAlert[] = []
  for (const l of lines) {
    if (l.month !== month || !isLimit(l)) continue
    const budget = -l.budget!
    const spent = Math.max(0, -l.amount)
    const allowed = Math.round((budget * day) / days)
    const row = { category: l.category, spent, budget, allowed, day, days }
    if (spent > budget) out.push({ ...row, state: 'over' })
    else if (spent > allowed && often.has(l.category)) out.push({ ...row, state: 'fast' })
  }
  return out.sort(
    (a, b) =>
      (a.state === 'over' ? 0 : 1) - (b.state === 'over' ? 0 : 1) ||
      b.spent / b.budget - a.spent / a.budget ||
      a.category.localeCompare(b.category),
  )
}

/** When `month` has data but no budget and an earlier month had some: the last month that did. Else null. */
export function lastBudgetedMonth(lines: readonly BudgetLine[], month: string): string | null {
  if (!lines.some((l) => l.month === month)) return null
  const last = lines.reduce((m, l) => (l.month <= month && l.month > m && isLimit(l) ? l.month : m), '')
  return last && last < month ? last : null
}

export interface MoneyStatus {
  /** This month. */
  month: string
  /** The day the data is known up to (dataDate.ts); null without data. */
  asOf: string | null
  alerts: BudgetAlert[]
  /** This month has no budgets, the last one that had some is this; null when all is as usual. */
  lastBudgeted: string | null
}

export function moneyStatus(input: {
  totals: readonly MoneyTotal[]
  /** At least this month's and the PACE_MONTHS before. */
  tx: readonly MoneyTransaction[]
  rules: readonly MoneyBudget[]
  choices: readonly MoneyBudgetChoice[]
  today: string
}): MoneyStatus {
  const { tx, today } = input
  const month = today.slice(0, 7)
  const totals = input.totals.filter((t) => t.month <= month)
  const asOf = dataDate(tx, totals, today)
  const { lines } = applyBudgets(totals, input.rules, input.choices, month)
  return {
    month,
    asOf,
    alerts: asOf ? budgetAlerts(lines, month, asOf, oftenPaid(tx, month)) : [],
    lastBudgeted: lastBudgetedMonth(lines, month),
  }
}

/** The budget line of Life: what is off and how old the data is; null when there is nothing to say. */
export function budgetSummary(s: MoneyStatus, today: string): { text: string; date: string } | null {
  if (!s.asOf) return null
  const over = s.alerts.filter((a) => a.state === 'over').length
  const fast = s.alerts.length - over
  const text = s.lastBudgeted
    ? `nessun budget a ${monthLabel(s.month)}`
    : [over > 0 && `▲ ${over} oltre`, fast > 0 && `⏩ ${fast} troppo veloc${fast === 1 ? 'e' : 'i'}`]
        .filter(Boolean)
        .join(' · ')
  return text ? { text, date: dataLabel(s.asOf, today) } : null
}

/** "Ristoranti: 120 € su 100 € · sopra di 20 €" / "Spesa: 200 € su 300 € al giorno 12 su 30 · troppo veloce". */
export function alertText(a: BudgetAlert, euro: (c: number) => string): string {
  if (a.state === 'over')
    return `${a.category}: ${euro(a.spent)} su ${euro(a.budget)} · sopra di ${euro(a.spent - a.budget)}`
  return `${a.category}: ${euro(a.spent)} su ${euro(a.budget)} al giorno ${a.day} su ${a.days} · troppo veloce (ritmo ${euro(a.allowed)})`
}
