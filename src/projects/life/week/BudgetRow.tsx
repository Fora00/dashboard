import type { BudgetAlert } from '../../money/budgetAlerts'
import { LinkRow } from './LinkRow'

/** This month's budget alerts as one line; nothing when every budget is fine. The list is in Soldi. */
export function BudgetRow({ alerts }: { alerts: BudgetAlert[] | undefined }) {
  if (!alerts || alerts.length === 0) return null
  const over = alerts.filter((a) => a.state === 'over').length
  const fast = alerts.length - over
  const parts = [over > 0 && `▲ ${over} oltre`, fast > 0 && `⏩ ${fast} troppo veloc${fast === 1 ? 'e' : 'i'}`]
  return <LinkRow project="money" title="💶 Budget" summary={parts.filter(Boolean).join(' · ')} />
}
