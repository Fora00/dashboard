import type { MoneyTransaction } from '../../lib/db'
import { mostCommon, normalizeTitle } from './recurring'

// MO23: spending by payee. The spend transactions (findRecurring.ts spendOf:
// money out, no Gestione, no loans) grouped by their normalized title, the
// same key as the recurring payments ("Esselunga 123" = "ESSELUNGA"); no
// manual merges (owner's choice, 2026-12-14). One year (12 month buckets) or
// all years (one bucket per year). Pure: no Dexie, tested on fakes.

export type PayeeScope = { year: number } | 'all'

export interface Payee {
  /** The normalized title ('' for titles that normalize to nothing). */
  key: string
  /** The most common original title (the latest on a tie). */
  name: string
  /** Cents, positive (money out). */
  total: number
  count: number
  /** Its categories, the biggest total first. */
  categories: string[]
  /** Cents per bucket (see payeeBuckets), positive. */
  series: number[]
  /** Its transactions, newest first. */
  tx: MoneyTransaction[]
}

/** Years with at least one transaction, newest first. */
export const payeeYears = (tx: readonly MoneyTransaction[]) =>
  [...new Set(tx.map((t) => Number(t.date.slice(0, 4))))].sort((a, b) => b - a)

/** The buckets of a scope: 'YYYY-MM' × 12 for a year, 'YYYY' from the first to the last year for all. */
export function payeeBuckets(tx: readonly MoneyTransaction[], scope: PayeeScope): string[] {
  if (scope !== 'all') return Array.from({ length: 12 }, (_, i) => `${scope.year}-${String(i + 1).padStart(2, '0')}`)
  const years = payeeYears(tx)
  if (years.length === 0) return []
  const out: string[] = []
  for (let y = years[years.length - 1]!; y <= years[0]!; y++) out.push(String(y))
  return out
}

const newestFirst = (a: MoneyTransaction, b: MoneyTransaction) =>
  a.date === b.date ? b.id.localeCompare(a.id) : a.date < b.date ? 1 : -1

/** The payees of the spend transactions in a scope, the biggest total first. */
export function payeeRows(spend: readonly MoneyTransaction[], scope: PayeeScope): Payee[] {
  const inScope = scope === 'all' ? spend : spend.filter((t) => t.date.startsWith(`${scope.year}-`))
  const buckets = payeeBuckets(inScope, scope)
  const index = new Map(buckets.map((b, i) => [b, i]))
  const bucketOf = (t: MoneyTransaction) => index.get(scope === 'all' ? t.date.slice(0, 4) : t.date.slice(0, 7))!
  const groups = new Map<string, MoneyTransaction[]>()
  for (const t of inScope) {
    if (t.amount >= 0) continue
    const key = normalizeTitle(t.title)
    const g = groups.get(key)
    if (g) g.push(t)
    else groups.set(key, [t])
  }
  const out: Payee[] = []
  for (const [key, list] of groups) {
    const tx = [...list].sort(newestFirst)
    const oldestFirst = [...tx].reverse()
    const series = buckets.map(() => 0)
    const perCategory = new Map<string, number>()
    let total = 0
    for (const t of tx) {
      total -= t.amount
      series[bucketOf(t)]! -= t.amount
      perCategory.set(t.category, (perCategory.get(t.category) ?? 0) - t.amount)
    }
    out.push({
      key,
      name: mostCommon(oldestFirst.map((t) => t.title.trim())) || 'Senza titolo',
      total,
      count: tx.length,
      categories: [...perCategory].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c),
      series,
      tx,
    })
  }
  return out.sort((a, b) => b.total - a.total || a.key.localeCompare(b.key))
}
