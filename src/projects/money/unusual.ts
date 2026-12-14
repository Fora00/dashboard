import type { MoneyTransaction } from '../../lib/db'
import { addMonths } from './moneyPeriod'
import { normalizeTitle } from './recurring'

// MO28: unusual spending in one month, from the spend transactions
// (findRecurring.ts spendOf). Owner's thresholds (2026-12-14):
// - a transaction more than UNUSUAL_FACTOR × the usual and at least
//   UNUSUAL_MIN_EXTRA more: the usual is the median of the same payee's
//   payments in the BASELINE_MONTHS before its month (when it has at least
//   MIN_BASELINE of them), else of its category's;
// - a category with spend this month and none in the QUIET_MONTHS before:
//   'nuova' (never seen) or 'tornata' (seen earlier). Only when the
//   transactions reach back far enough to know (some before the quiet window).
// Each flag has a stable id (not the positional transaction id, which a
// re-import may shift): the owner's "Ok, lo so" stores it in the synced
// money_unusual_dismissals. Pure, tested on fakes.

export const UNUSUAL_FACTOR = 3
export const UNUSUAL_MIN_EXTRA = 5000
export const BASELINE_MONTHS = 12
export const MIN_BASELINE = 3
export const QUIET_MONTHS = 6
/** Longest flag id (the migration's check). */
export const MAX_UNUSUAL_ID_LENGTH = 300

export interface UnusualTx {
  kind: 'tx'
  id: string
  tx: MoneyTransaction
  /** The usual amount it is compared with, cents positive. */
  usual: number
  /** What the usual is of: its payee or its category. */
  basis: 'payee' | 'category'
}

export interface UnusualCategory {
  kind: 'category'
  id: string
  category: string
  status: 'nuova' | 'tornata'
  /** Spend this month, cents positive. */
  total: number
  /** 'tornata': the last month with spend before. */
  lastSeen: string | null
}

export type Unusual = UnusualTx | UnusualCategory

export const unusualTxId = (t: MoneyTransaction) =>
  `tx:${t.date}:${t.amount}:${normalizeTitle(t.title) || t.category}`.slice(0, MAX_UNUSUAL_ID_LENGTH)
export const unusualCategoryId = (month: string, category: string) =>
  `cat:${month}:${category}`.slice(0, MAX_UNUSUAL_ID_LENGTH)

/** A flag id as stored: 1..MAX characters, no surrounding spaces, tx: or cat: prefix. */
export const isUnusualId = (v: unknown): v is string =>
  typeof v === 'string' &&
  v.length > 0 &&
  v.length <= MAX_UNUSUAL_ID_LENGTH &&
  v === v.trim() &&
  (v.startsWith('tx:') || v.startsWith('cat:'))

const median = (v: readonly number[]) => {
  const s = [...v].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2)
}

/** The month's unusual transactions (biggest first), then its new or returning categories (biggest first). */
export function findUnusual(spend: readonly MoneyTransaction[], month: string): Unusual[] {
  const out = spend.filter((t) => t.amount < 0)
  const baseFrom = addMonths(month, -BASELINE_MONTHS)
  const base = out.filter((t) => t.month >= baseFrom && t.month < month)
  const byPayee = new Map<string, number[]>()
  const byCategory = new Map<string, number[]>()
  for (const t of base) {
    const k = normalizeTitle(t.title)
    if (k) byPayee.set(k, [...(byPayee.get(k) ?? []), -t.amount])
    byCategory.set(t.category, [...(byCategory.get(t.category) ?? []), -t.amount])
  }
  const now = out.filter((t) => t.month === month)
  const txFlags: UnusualTx[] = []
  for (const t of now) {
    const payee = byPayee.get(normalizeTitle(t.title))
    const cat = byCategory.get(t.category)
    const [values, basis] =
      payee && payee.length >= MIN_BASELINE
        ? [payee, 'payee' as const]
        : cat && cat.length >= MIN_BASELINE
          ? [cat, 'category' as const]
          : [null, null]
    if (!values || !basis) continue
    const usual = median(values)
    const amount = -t.amount
    if (amount > UNUSUAL_FACTOR * usual && amount - usual >= UNUSUAL_MIN_EXTRA)
      txFlags.push({ kind: 'tx', id: unusualTxId(t), tx: t, usual, basis })
  }
  txFlags.sort((a, b) => a.tx.amount - b.tx.amount || a.id.localeCompare(b.id))

  const quietFrom = addMonths(month, -QUIET_MONTHS)
  const reachesBack = out.some((t) => t.month < quietFrom)
  const catFlags: UnusualCategory[] = []
  if (reachesBack) {
    const totals = new Map<string, number>()
    for (const t of now) totals.set(t.category, (totals.get(t.category) ?? 0) - t.amount)
    for (const [category, total] of totals) {
      const before = out.filter((t) => t.category === category && t.month < month)
      if (before.some((t) => t.month >= quietFrom)) continue
      const lastSeen = before.reduce<string | null>((m, t) => (m === null || t.month > m ? t.month : m), null)
      catFlags.push({
        kind: 'category',
        id: unusualCategoryId(month, category),
        category,
        status: lastSeen ? 'tornata' : 'nuova',
        total,
        lastSeen,
      })
    }
    catFlags.sort((a, b) => b.total - a.total || a.category.localeCompare(b.category))
  }
  return [...txFlags, ...catFlags]
}
