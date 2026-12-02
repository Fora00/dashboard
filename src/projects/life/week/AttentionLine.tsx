import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifePlan } from '../../../lib/db'
import { attentionLine, monthOf } from '../model'
import { useMonthLead } from './useMonthLead'

/**
 * "Attenzione: Rel 55% · Env 8% (lead Env) · Lente: Health"; the plan's
 * `engines` first, else the week's engine history row (EA1b, no lens);
 * nothing without either.
 */
export function AttentionLine({ plan }: { plan: LifePlan }) {
  const lead = useMonthLead(monthOf(plan.week))
  const history = useLiveQuery(() => db.lifeEngineWeeks.get(plan.week), [plan.week])
  const line = attentionLine(plan, lead ?? null, history ?? null)
  if (!line) return null
  return (
    <p className="mb-3 text-xs text-slate-600 dark:text-slate-300" data-testid="attention-line">
      {line}
    </p>
  )
}
