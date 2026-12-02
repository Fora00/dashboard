import type { EngineHistoryPlan } from './model'
import { mondayIsoWeek } from './model'

// The preview of an engine history import (EA1b) in the import hub (/import):
// the week range and how many weeks are new / changed / unchanged. Counts
// only; planning and writing stay with the hub (importKinds.ts).

function weekName(monday: string): string {
  return `${mondayIsoWeek(monday)} (${Number(monday.slice(8, 10))}/${Number(monday.slice(5, 7))})`
}

export function EngineHistoryImportPreview({ plan }: { plan: EngineHistoryPlan }) {
  const total = plan.added.length + plan.changed.length + plan.unchanged
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-slate-800 dark:text-slate-100" data-testid="engines-import-summary">
        {plan.from && plan.to ? `${mondayIsoWeek(plan.from)} → ${mondayIsoWeek(plan.to)}: ` : ''}
        {plan.added.length} nuove, {plan.changed.length} cambiate, {plan.unchanged} invariate
      </p>
      {plan.changed.length > 0 && (
        <p className="text-xs text-amber-700 dark:text-amber-400" data-testid="engines-import-changed">
          Cambiate: {plan.changed.map(weekName).join(', ')}
        </p>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {total === 1 ? '1 settimana' : `${total} settimane`} di numeri dal Mac (lavoro e conversazioni per engine,
        abitudini, salute fisica), nessun testo. Le settimane che il link non porta restano come sono; dove la settimana
        ha già gli engines del piano, contano quelli.
      </p>
    </div>
  )
}
