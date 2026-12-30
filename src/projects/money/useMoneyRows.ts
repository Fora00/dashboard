import { useLiveQuery } from 'dexie-react-hooks'
import { db, type MoneyBalance, type MoneyTotal, type MoneyTransaction } from '../../lib/db'
import { useToday } from '../../lib/useToday'

// Soldi (RV12): the one "up to this month" cut. GreenBooks also holds scheduled movements of the months to come;
// no Soldi page shows them (owner's decision, 2026-12-27). Every page reads its rows here, never from db.money*
// directly; only the imports and the budget writers (lib/moneySync.ts) see the future rows. undefined while loading.

export function useMoneyTotals(): MoneyTotal[] | undefined {
  const month = useToday().slice(0, 7)
  return useLiveQuery(() => db.moneyTotals.where('month').belowOrEqual(month).toArray(), [month])
}

export function useMoneyBalances(): MoneyBalance[] | undefined {
  const month = useToday().slice(0, 7)
  return useLiveQuery(() => db.moneyBalances.where('month').belowOrEqual(month).toArray(), [month])
}

/** The transactions of the months `from`..`to` (default: all), never past this month. */
export function useMoneyTransactions(from = '', to = '9999-12'): MoneyTransaction[] | undefined {
  const month = useToday().slice(0, 7)
  const end = to < month ? to : month
  return useLiveQuery(
    async () => (from > end ? [] : db.moneyTransactions.where('month').between(from, end, true, true).toArray()),
    [from, end],
  )
}
