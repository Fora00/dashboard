import type { MoneyKind, MoneyTransaction } from '../../lib/db'
import type { Group } from './moneyGroups'
import { coveredDays } from './dataDate'
import { addMonths, currentMonth, monthsIn } from './moneyPeriod'
import { ADJUST_CATEGORY, categoryRows, isAdjust, totalsOf, type Line, type Totals } from './moneyStats'

// Soldi year view (MO21): the pure part of the page's "Anno" mode
// (MoneyYear.tsx). One year at a time: its span (a past year is whole; the
// year in progress runs from January to the newest month with data), the
// same span of the year before (the month in progress counted day by day from
// the single transactions when they are there), the biggest spend
// transactions, the 12 month bars Need/Want and the year budget per category.
// No React, no Dexie; all amounts in cents.

/** The years the year view can page through: those of the month navigation, oldest first. */
export function navYears(months: readonly string[]): number[] {
  return [...new Set(months.map((m) => Number(m.slice(0, 4))))].sort((a, b) => a - b)
}

export interface YearSpan {
  year: number
  /** 'YYYY-01'. */
  from: string
  /** 'YYYY-12' for a past year; the newest month with data for the year in progress. */
  to: string
  /** The calendar year today. */
  inProgress: boolean
  /** The data's day of month (dataDate.ts; today without it) when `to` is the calendar month (still filling up), else null. */
  day: number | null
}

/**
 * The span of `year` shown in the year view. `months` are the navigation months
 * (up to the calendar month). A past year is January → December. The year in
 * progress is January → its newest month with data; when that is the calendar
 * month, `day` is the day the data (`asOf`) reaches.
 */
export function yearSpan(year: number, months: readonly string[], now: Date, asOf?: string | null): YearSpan {
  const from = `${year}-01`
  const inProgress = year === now.getFullYear()
  if (!inProgress) return { year, from, to: `${year}-12`, inProgress, day: null }
  const cur = currentMonth(now)
  const own = months.filter((m) => m.startsWith(`${year}-`) && m <= cur)
  const to = own.length ? own[own.length - 1]! : cur
  const day = asOf ? Math.max(1, coveredDays(asOf, cur).covered) : now.getDate()
  return { year, from, to, inProgress, day: to === cur ? day : null }
}

/** The lines from `from` to `to` (months, inclusive). */
export function spanLines<T extends { month: string }>(lines: readonly T[], from: string, to: string): T[] {
  return lines.filter((l) => l.month >= from && l.month <= to)
}

/** Per category, its kind as carried by its newest row (to read single transactions as totals lines). */
export function kindIndex(lines: readonly Pick<Line, 'month' | 'category' | 'kind'>[]): Map<string, MoneyKind> {
  const out = new Map<string, { month: string; kind: MoneyKind }>()
  for (const l of lines) {
    const old = out.get(l.category)
    if (!old || l.month > old.month) out.set(l.category, { month: l.month, kind: l.kind })
  }
  return new Map([...out].map(([c, v]) => [c, v.kind]))
}

/**
 * Single transactions of one month up to `day` (inclusive), as totals lines:
 * one per category, its kind from the month's own row when there is one, else
 * from `kinds` (the category's newest row), else auto.
 */
export function txAsLines(
  tx: readonly MoneyTransaction[],
  month: string,
  day: number,
  monthLines: readonly Line[],
  kinds: ReadonlyMap<string, MoneyKind>,
): Line[] {
  const own = new Map(monthLines.filter((l) => l.month === month).map((l) => [l.category, l.kind]))
  const sums = new Map<string, number>()
  for (const t of tx) {
    if (t.month !== month || Number(t.date.slice(8, 10)) > day) continue
    sums.set(t.category, (sums.get(t.category) ?? 0) + t.amount)
  }
  return [...sums].map(([category, amount]) => ({
    month,
    category,
    kind: own.get(category) ?? kinds.get(category) ?? 'auto',
    amount,
    budget: null,
  }))
}

export interface YearCompare {
  /** The year compared with (the year before). */
  year: number
  totals: Totals
  /** How many months of the compared span have rows, out of `length`. */
  covered: number
  length: number
  /**
   * The year in progress only, when the span ends in the calendar month: that
   * month a year before, counted up to the same day from the transactions
   * ('tx'), or whole because none were imported for it ('whole').
   */
  partial: { month: string; day: number; source: 'tx' | 'whole' } | null
  /** The compared span's lines (MO24: the per-category changes). */
  lines: Line[]
}

/**
 * The same span of the year before. Months before the last come from the
 * monthly totals. When the span ends in the month still filling up (span.day),
 * that month a year before counts only its transactions up to the same day,
 * if `prevMonthTx` holds any for it; otherwise its whole total (and says so).
 * null when the year before has no rows in the span at all.
 */
export function yearComparison(
  lines: readonly Line[],
  prevMonthTx: readonly MoneyTransaction[],
  span: YearSpan,
): YearCompare | null {
  const from = addMonths(span.from, -12)
  const to = addMonths(span.to, -12)
  const months = monthsIn({ from, to })
  let prev = spanLines(lines, from, to)
  let partial: YearCompare['partial'] = null
  if (span.day !== null) {
    const txOf = prevMonthTx.filter((t) => t.month === to)
    if (txOf.length > 0) {
      const head = prev.filter((l) => l.month !== to)
      prev = [...head, ...txAsLines(txOf, to, span.day, spanLines(lines, to, to), kindIndex(lines))]
      partial = { month: to, day: span.day, source: 'tx' }
    } else {
      partial = { month: to, day: span.day, source: 'whole' }
    }
  }
  const covered = new Set(prev.map((l) => l.month)).size
  if (covered === 0) return null
  return { year: span.year - 1, totals: totalsOf(prev), covered, length: months.length, partial, lines: prev }
}

/** Ubers whose money out is never spend (moneyGroups.ts). */
const NOT_SPEND_UBERS = new Set(['debiti', 'gestioni'])

/**
 * The `n` biggest money-out transactions of `year` (up to `lastDate` when
 * given), biggest first (then the older first). Left out: the Gestione
 * category, categories whose uber is debiti or gestioni, and loan (pass)
 * categories; rent and every other spend stay in.
 */
export function topSpend(
  tx: readonly MoneyTransaction[],
  year: number,
  groups: ReadonlyMap<string, Group>,
  kinds: ReadonlyMap<string, MoneyKind>,
  n = 10,
  lastDate: string | null = null,
): MoneyTransaction[] {
  const prefix = `${year}-`
  return tx
    .filter(
      (t) =>
        t.amount < 0 &&
        t.month.startsWith(prefix) &&
        (lastDate === null || t.date <= lastDate) &&
        t.category !== ADJUST_CATEGORY &&
        !NOT_SPEND_UBERS.has(groups.get(t.category)?.uber ?? '') &&
        kinds.get(t.category) !== 'pass',
    )
    .sort((a, b) => a.amount - b.amount || a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .slice(0, n)
}

export interface MonthBar {
  month: string
  need: number
  want: number
  /** Money out that is neither Need nor Want. */
  none: number
  /** One-offs (only when asked for). */
  one: number
  income: number
  /** The month has rows. */
  data: boolean
}

/** Per month, recurring spend split Need / Want / neither, one-offs apart (when asked) and income. */
export function needWantBars(
  lines: readonly Line[],
  groups: ReadonlyMap<string, Group>,
  months: readonly string[],
  withOneoff: boolean,
): MonthBar[] {
  const byMonth = new Map<string, Line[]>(months.map((m) => [m, []]))
  for (const l of lines) byMonth.get(l.month)?.push(l)
  return months.map((month) => {
    const ls = byMonth.get(month)!
    const bar: MonthBar = {
      month,
      need: 0,
      want: 0,
      none: 0,
      one: 0,
      income: totalsOf(ls).income,
      data: ls.length > 0,
    }
    for (const r of categoryRows(ls, 'spend', null)) {
      if (r.value <= 0) continue
      const u = groups.get(r.category)?.uber
      if (u === 'need') bar.need += r.value
      else if (u === 'want') bar.want += r.value
      else bar.none += r.value
    }
    if (withOneoff) for (const r of categoryRows(ls, 'oneoff', null)) if (r.value > 0) bar.one += r.value
    return bar
  })
}

export interface YearBudgetRow {
  category: string
  /** Money out in the months that had a budget (positive). */
  spent: number
  /** Sum of the effective monthly budgets (positive). */
  budget: number
  /** spent / budget. */
  used: number
  /** spent − budget when positive, else 0. */
  over: number
  /** Months with a budget, ascending. */
  budgetMonths: string[]
  /** Months the category has a row in, within the span. */
  rowMonths: number
}

/**
 * The year budget per category over `from`…`to`: for each spend category with
 * a budget in some month of the span (the effective one, after applyBudgets),
 * the money out in those months against the sum of their budgets. Only the
 * months with a budget count, so a budget set in October is not "over" for
 * January's spending. Income budgets, loans and Gestione are left out. Sorted
 * by share used, highest first.
 */
export function yearBudgets(lines: readonly Line[], from: string, to: string): YearBudgetRow[] {
  const acc = new Map<string, { spent: number; budget: number; months: string[]; rows: Set<string> }>()
  for (const l of spanLines(lines, from, to)) {
    if (isAdjust(l) || l.kind === 'pass' || l.kind === 'income') continue
    let r = acc.get(l.category)
    if (!r) acc.set(l.category, (r = { spent: 0, budget: 0, months: [], rows: new Set() }))
    r.rows.add(l.month)
    if (l.budget === null || l.budget >= 0) continue
    r.spent -= l.amount
    r.budget -= l.budget
    r.months.push(l.month)
  }
  return [...acc]
    .filter(([, r]) => r.months.length > 0 && r.budget > 0)
    .map(([category, r]) => ({
      category,
      spent: r.spent,
      budget: r.budget,
      used: r.spent / r.budget,
      over: Math.max(0, r.spent - r.budget),
      budgetMonths: [...new Set(r.months)].sort(),
      rowMonths: r.rows.size,
    }))
    .sort((a, b) => b.used - a.used || a.category.localeCompare(b.category))
}
