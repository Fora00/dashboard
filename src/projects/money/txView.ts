import type { MoneyTransaction } from '../../lib/db'
import { monthLabel } from './moneyPeriod'

// MO20: what the month view shows for one category (MoneyTxList.tsx). Pure.

const nOf = (id: string) => Number(id.slice(id.lastIndexOf(':') + 1)) || 0

/** One category's rows, newest first (date, then the later position in the month), and their signed total. */
export function categoryTx(
  rows: readonly MoneyTransaction[],
  category: string,
): { list: MoneyTransaction[]; total: number } {
  const list = rows
    .filter((t) => t.category === category)
    .sort((a, b) => (a.date === b.date ? nOf(b.id) - nOf(a.id) : a.date < b.date ? 1 : -1))
  return { list, total: list.reduce((s, t) => s + t.amount, 0) }
}

/** What a transaction list covers (MO21): one month ('YYYY-MM') or a whole year. */
export type TxScope = { month: string } | { year: number }

/** "nov 2026" or "2026". */
export const scopeLabel = (s: TxScope) => ('month' in s ? monthLabel(s.month) : String(s.year))
