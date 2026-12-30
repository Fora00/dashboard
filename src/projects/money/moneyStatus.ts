import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { useToday } from '../../lib/useToday'
import { PACE_MONTHS, budgetSummary, moneyStatus, type MoneyStatus } from './budgetAlerts'
import { addMonths } from './moneyPeriod'

// Soldi (RV12): the reader money gives to itself and to Life: how old the data is, this month's budget alerts,
// budgets missing. The rules are in budgetAlerts.ts; this only fetches the rows (Dexie, local-first).

export async function readMoneyStatus(today: string): Promise<MoneyStatus> {
  const month = today.slice(0, 7)
  const [totals, tx, rules, choices] = await Promise.all([
    db.moneyTotals.where('month').belowOrEqual(month).toArray(),
    db.moneyTransactions.where('month').between(addMonths(month, -PACE_MONTHS), month, true, true).toArray(),
    db.moneyBudgets.toArray(),
    db.moneyBudgetChoices.toArray(),
  ])
  return moneyStatus({ totals, tx, rules, choices, today })
}

/** undefined while loading. */
export function useMoneyStatus(): MoneyStatus | undefined {
  const today = useToday()
  return useLiveQuery(() => readMoneyStatus(today), [today])
}

/** Life's budget line; null when there is nothing to say (or still loading). */
export function useBudgetSummary(): { text: string; date: string } | null {
  const today = useToday()
  const status = useMoneyStatus()
  return status ? budgetSummary(status, today) : null
}
