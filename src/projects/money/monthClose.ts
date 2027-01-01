import { useLiveQuery } from 'dexie-react-hooks'
import { db, type MoneyBalance, type MoneyBudget, type MoneyBudgetChoice, type MoneyTotal } from '../../lib/db'
import { monthSummary } from './balancesStats'
import { applyBudgets } from './moneyBudgets'
import { addMonths } from './moneyPeriod'
import { categoryRows, keptOf, totalsOf } from './moneyStats'

// Soldi in Life's month review (RV13): what was kept, the categories over budget, how Patrimonio moved. Cents.

export interface MonthClose {
  kept: number
  /** Categories with a budget; 0 = no budgets that month, which is not "all within budget". */
  budgeted: number
  /** Over budget, the biggest overrun first. */
  over: { category: string; by: number }[]
  /** Change of Patrimonio from the month before; null when one of the two has no balances. */
  change: number | null
}

/** null when Soldi has nothing for `month`. */
export function monthClose(
  input: {
    totals: readonly MoneyTotal[]
    rules: readonly MoneyBudget[]
    choices: readonly MoneyBudgetChoice[]
    balances: readonly MoneyBalance[]
  },
  month: string,
): MonthClose | null {
  const totals = input.totals.filter((t) => t.month === month)
  if (totals.length === 0) return null
  const { lines } = applyBudgets(totals, input.rules, input.choices, month)
  const rows = [...categoryRows(lines, 'spend', null), ...categoryRows(lines, 'oneoff', null)]
  const has = input.balances.some((b) => b.month === month)
  const { now, prev } = monthSummary(input.balances, month)
  return {
    kept: keptOf(totalsOf(lines)),
    budgeted: rows.filter((r) => r.budget !== null && r.budget > 0).length,
    over: rows
      .filter((r) => r.over > 0)
      .map((r) => ({ category: r.category, by: r.over }))
      .sort((a, b) => b.by - a.by),
    change: has && prev ? now.total - prev.total : null,
  }
}

/** undefined while loading. */
export function useMonthClose(month: string): MonthClose | null | undefined {
  return useLiveQuery(async () => {
    const [totals, rules, choices, balances] = await Promise.all([
      db.moneyTotals.where('month').equals(month).toArray(),
      db.moneyBudgets.toArray(),
      db.moneyBudgetChoices.toArray(),
      db.moneyBalances.where('month').between(addMonths(month, -1), month, true, true).toArray(),
    ])
    return monthClose({ totals, rules, choices, balances }, month)
  }, [month])
}
