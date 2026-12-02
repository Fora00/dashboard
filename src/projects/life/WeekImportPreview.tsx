import type { LifePlan } from '../../lib/db'
import { diffPlans } from './model'

// The counts + diff-against-the-stored-plan of a Life week about to be saved,
// shared by PlanPreview (LifeImport and LifeEditor, with their Save button)
// and the import hub (/import). Renders only.

export interface WeekImportView {
  plan: LifePlan
  /** The currently stored plan for this week, or null (first import). */
  existingPlan: LifePlan | null
  /** What the JSON carried but the app ignores (validatePlan's warnings, e.g. retired trackers). */
  warnings?: readonly string[]
}

export function WeekImportPreview({ plan: { plan, existingPlan, warnings = [] } }: { plan: WeekImportView }) {
  const diff = diffPlans(existingPlan, plan)
  return (
    <div className="space-y-3 text-sm">
      <p className="font-medium text-slate-800 dark:text-slate-100" data-testid="week-import-title">
        Settimana del {plan.week}
      </p>
      <ul className="space-y-0.5 text-slate-600 dark:text-slate-300">
        <li>
          {plan.focus.length} {plan.focus.length === 1 ? 'focus' : 'focus'}
        </li>
        <li>
          {plan.tasks.length} {plan.tasks.length === 1 ? 'task' : 'task'}
        </li>
        <li>
          {plan.sundayCheck.length}{' '}
          {plan.sundayCheck.length === 1 ? 'domanda della domenica' : 'domande della domenica'}
        </li>
        <li>
          {plan.rules.length} {plan.rules.length === 1 ? 'regola' : 'regole'}
        </li>
        <li>{plan.checkins.length} check-in</li>
        {plan.playbook && (
          <li>
            Playbook: {plan.playbook.section} — {plan.playbook.practice}
          </li>
        )}
        {plan.recap && plan.recap.length > 0 && (
          <li>
            {plan.recap.length} {plan.recap.length === 1 ? 'riga di recap' : 'righe di recap'}
          </li>
        )}
      </ul>

      <div className="border-t border-slate-200 pt-2 dark:border-slate-800" data-testid="week-import-diff">
        {diff.firstImport ? (
          <p className="text-slate-500 dark:text-slate-400">Prima importazione di questa settimana.</p>
        ) : diff.unchanged ? (
          <p className="text-slate-500 dark:text-slate-400">Identica al piano salvato: non cambia nulla.</p>
        ) : (
          <ul className="list-disc space-y-0.5 pl-5 text-slate-600 dark:text-slate-300">
            {diff.summary.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        )}
      </div>

      {warnings.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-amber-700 dark:text-amber-400">
          {warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
