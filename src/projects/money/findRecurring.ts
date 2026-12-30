import type { MoneyRecurringChoice, MoneyTotal, MoneyTransaction } from '../../lib/db'
import { groupIndex } from './moneyGroups'
import { confirmedKeys, detectRecurring, spendTx, type Recurring } from './recurring'
import { kindIndex } from './yearView'

// The recurring payments of the imported transactions, as the /soldi/ricorrenti
// page (MO22) shows them; also counted by the MO14 category page (MO30).
// spendOf: the spend transactions, also grouped by payee on /soldi/beneficiari (MO23).

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The recurring payments found in the transactions (also used by the MO14 category page). */
export function findRecurring(
  tx: readonly MoneyTransaction[],
  lines: readonly MoneyTotal[],
  choices: readonly MoneyRecurringChoice[],
  today: string,
): Recurring[] {
  // A scheduled payment says nothing on how far the data goes: counting it would turn an old import into "sparito".
  const dataEnd = tx.reduce((m, t) => (t.date <= today && t.date > m ? t.date : m), '')
  return detectRecurring(spendOf(tx, lines, today), today, {
    confirmed: confirmedKeys(choices),
    dataEnd,
  })
}

/** The spend transactions of the recurring and payee pages: money out, not Gestione, not a loan, not in the future. */
export function spendOf(tx: readonly MoneyTransaction[], lines: readonly MoneyTotal[], today: string) {
  const ubers = new Map([...groupIndex(lines)].map(([c, g]) => [c, g.uber]))
  return spendTx(tx, today, kindIndex(lines), ubers)
}
