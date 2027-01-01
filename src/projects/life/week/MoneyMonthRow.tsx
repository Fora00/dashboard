import { signedEuro } from '../../money/balancesStats'
import { useMonthClose } from '../../money/monthClose'
import { euro } from '../../money/moneyStats'
import { LinkRow } from './LinkRow'

/** The month's money in three facts (money's own reader); a tap opens that month in Soldi. Nothing without data;
 *  a month not over yet says "finora". */
export function MoneyMonthRow({ month, partial }: { month: string; partial: boolean }) {
  const m = useMonthClose(month)
  if (!m) return null
  const named = m.over.slice(0, 2).map((o) => `${o.category} +${euro(o.by)}`)
  const more = m.over.length > 2 ? ` e altre ${m.over.length - 2}` : ''
  const budgets =
    m.budgeted === 0 ? 'nessun budget' : m.over.length === 0 ? 'tutto entro i budget' : `▲ ${named.join(', ')}${more}`
  return (
    <LinkRow
      project="money"
      query={`?mese=${month}`}
      title="💶 Soldi"
      summary={
        <>
          <span className="block">
            {partial && 'finora '}messo da parte {signedEuro(m.kept)}
          </span>
          <span className="block">{budgets}</span>
          {m.change !== null && <span className="block">Patrimonio {signedEuro(m.change)}</span>}
        </>
      }
    />
  )
}
