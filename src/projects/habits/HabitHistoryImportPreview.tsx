import type { HistoryPlan } from './habitHistoryImport'
import { versionDate } from './habitVersions'

// The preview of a habit-history import (HB-AUTO B2) in the import hub: one row per line of the file, with
// its habit, the day it counts from, the lines and the note, and whether it is new, changed or already
// there. Renders only.

export function HabitHistoryImportPreview({ plan }: { plan: HistoryPlan }) {
  const count = (s: string) => plan.rows.filter((r) => r.status === s).length
  return (
    <>
      <p className="text-sm font-medium" data-testid="habit-history-import-summary">
        {count('new')} nuove, {count('update')} da aggiornare, {count('same')} già presenti
        {count('invalid') > 0 ? `, ${count('invalid')} non valide` : ''}
      </p>
      <ul className="space-y-2">
        {plan.rows.map((r, i) =>
          r.status === 'invalid' ? (
            <li
              key={i}
              className="rounded-xl border border-rose-300 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:text-rose-300"
            >
              <span className="font-medium">{r.label}</span> · {versionDate(r.validFrom)}: {r.errors.join('; ')}
            </li>
          ) : (
            <li
              key={r.version.id}
              className={`rounded-xl border px-3 py-2 text-sm ${
                r.status === 'same'
                  ? 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">
                  {r.habit.emoji} {r.habit.name}
                </span>
                <span className="tabular-nums">{versionDate(r.version.validFrom)}</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                  {r.status === 'new' ? 'nuova' : r.status === 'update' ? 'da aggiornare' : 'già presente'}
                </span>
              </div>
              {r.version.changes.length > 0 && (
                <ul className="mt-1 space-y-0.5">
                  {r.version.changes.map((l, j) => (
                    <li key={j} className="break-words">
                      {l}
                    </li>
                  ))}
                </ul>
              )}
              {r.version.note && <p className="mt-1 break-words italic">“{r.version.note}”</p>}
            </li>
          ),
        )}
      </ul>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Solo lo storico delle abitudini (ricostruito da Life): abitudini e spunte restano come sono. I giorni e le
        settimane prima di ogni modifica verranno giudicati con le regole di allora.
      </p>
    </>
  )
}
