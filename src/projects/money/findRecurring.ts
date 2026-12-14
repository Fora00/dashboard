import type { MoneyRecurringChoice, MoneyTotal, MoneyTransaction } from '../../lib/db'
import { groupIndex } from './moneyGroups'
import { confirmedKeys, detectRecurring, spendTx, type Recurring } from './recurring'
import { kindIndex } from './yearView'

// The recurring payments of the imported transactions, as the /soldi/ricorrenti
// page (MO22) shows them; also counted by the MO14 category page (MO30).

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The recurring payments found in the transactions (also used by the MO14 category page). */
export function findRecurring(
  tx: readonly MoneyTransaction[],
  lines: readonly MoneyTotal[],
  choices: readonly MoneyRecurringChoice[],
  today: string,
): Recurring[] {
  const kinds = kindIndex(lines)
  const ubers = new Map([...groupIndex(lines)].map(([c, g]) => [c, g.uber]))
  const dataEnd = tx.reduce((m, t) => (t.date > m ? t.date : m), '')
  return detectRecurring(spendTx(tx, today, kinds, ubers), today, {
    confirmed: confirmedKeys(choices),
    dataEnd,
  })
}
