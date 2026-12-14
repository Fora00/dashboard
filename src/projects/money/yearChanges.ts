import type { MoneyTransaction } from '../../lib/db'
import { addMonths } from './moneyPeriod'
import type { CategoryRow } from './moneyStats'
import { payeeRows } from './payees'
import type { YearSpan } from './yearView'

// MO24, the pure part of two year-view additions (MoneyYearExtras.tsx):
// - year against year: per spend category the change from the same span of
//   the year before (categoryChanges, from the totals rows the tiles use), and
//   the payees that explain a category's change (payeeChanges, from the
//   transactions of both spans: spanTx);
// - the spending calendar: spend per day (dayTotals) coloured on a quantile
//   scale (heatScale), so a few huge days (rent, a trip) do not wash out the
//   rest (owner's choice, 2026-12-14).
// No React, no Dexie; cents.

export interface CategoryChange {
  category: string
  /** Money out this span / the same span a year before, cents positive. */
  cur: number
  prev: number
  /** cur − prev. */
  diff: number
}

/** Per category the change, the biggest change (either way) first; unchanged ones left out. */
export function categoryChanges(cur: readonly CategoryRow[], prev: readonly CategoryRow[]): CategoryChange[] {
  const acc = new Map<string, { cur: number; prev: number }>()
  for (const r of cur) acc.set(r.category, { cur: (acc.get(r.category)?.cur ?? 0) + r.value, prev: 0 })
  for (const r of prev) {
    const a = acc.get(r.category) ?? { cur: 0, prev: 0 }
    a.prev += r.value
    acc.set(r.category, a)
  }
  return [...acc]
    .map(([category, a]) => ({ category, cur: a.cur, prev: a.prev, diff: a.cur - a.prev }))
    .filter((c) => c.diff !== 0)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || a.category.localeCompare(b.category))
}

/**
 * The transactions of the year's span and of the same span a year before. When
 * the span ends in the month still filling up (span.day), that month counts up
 * to that day in both years.
 */
export function spanTx(
  tx: readonly MoneyTransaction[],
  span: YearSpan,
): { cur: MoneyTransaction[]; prev: MoneyTransaction[] } {
  const inSpan = (t: MoneyTransaction, from: string, to: string) =>
    t.month >= from && t.month <= to && (span.day === null || t.month < to || Number(t.date.slice(8, 10)) <= span.day)
  const pFrom = addMonths(span.from, -12)
  const pTo = addMonths(span.to, -12)
  return {
    cur: tx.filter((t) => inSpan(t, span.from, span.to)),
    prev: tx.filter((t) => inSpan(t, pFrom, pTo)),
  }
}

export interface PayeeChange {
  key: string
  name: string
  cur: number
  prev: number
  diff: number
}

/** One category's payees in both spans (spend transactions), the biggest change first; unchanged left out. */
export function payeeChanges(
  cur: readonly MoneyTransaction[],
  prev: readonly MoneyTransaction[],
  category: string,
): PayeeChange[] {
  const of = (list: readonly MoneyTransaction[]) =>
    payeeRows(
      list.filter((t) => t.category === category),
      'all',
    )
  const acc = new Map<string, PayeeChange>()
  for (const p of of(prev)) acc.set(p.key, { key: p.key, name: p.name, cur: 0, prev: p.total, diff: 0 })
  for (const p of of(cur)) {
    const a = acc.get(p.key)
    // The name of this year when it has one.
    acc.set(p.key, { key: p.key, name: p.name, cur: p.total, prev: a?.prev ?? 0, diff: 0 })
  }
  return [...acc.values()]
    .map((p) => ({ ...p, diff: p.cur - p.prev }))
    .filter((p) => p.diff !== 0)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || a.key.localeCompare(b.key))
}

/** Spend per day 'YYYY-MM-DD' → cents (positive), from spend transactions (money out only). */
export function dayTotals(spend: readonly MoneyTransaction[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const t of spend) if (t.amount < 0) out.set(t.date, (out.get(t.date) ?? 0) - t.amount)
  return out
}

/** Colour steps of the calendar besides 0 (no spend). */
export const HEAT_LEVELS = 4

/**
 * A quantile scale over the days with spend: level 1..HEAT_LEVELS, each level
 * about the same number of days, so the biggest days are the darkest without
 * squashing the others. 0 for no spend. `bounds` are the upper limits of
 * levels 1..HEAT_LEVELS-1 (for the legend).
 */
export function heatScale(values: readonly number[]): { level: (v: number) => number; bounds: number[] } {
  const sorted = values.filter((v) => v > 0).sort((a, b) => a - b)
  const bounds: number[] = []
  for (let k = 1; k < HEAT_LEVELS; k++) {
    if (sorted.length === 0) break
    bounds.push(sorted[Math.min(sorted.length - 1, Math.ceil((sorted.length * k) / HEAT_LEVELS) - 1)]!)
  }
  return {
    bounds,
    level: (v) => {
      if (v <= 0) return 0
      let l = 1
      for (const b of bounds) if (v > b) l++
      return Math.min(l, HEAT_LEVELS)
    },
  }
}
