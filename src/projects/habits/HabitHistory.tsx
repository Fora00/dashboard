import type { Habit } from '../../lib/db'
import { historyOf, versionDate, versionLines } from './habitVersions'

/**
 * "Storico modifiche" (HB-AUTO B2): every recorded change of the habit's rules, newest first, one row per
 * version: the day it counts from, its lines, the note, and "ricostruito da Life" on rebuilt rows. Read-only:
 * rows are written by the habit writers and the habit-history import, never edited here. Renders nothing for
 * a habit without history (made before the feature and never changed since).
 */
export function HabitHistory({ habit }: { habit: Habit }) {
  const versions = [...(historyOf(habit) ?? [])].reverse()
  if (versions.length === 0) return null
  return (
    <section aria-label="Storico modifiche" data-testid="habit-history" className="space-y-2">
      <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Storico modifiche</h3>
      <ol className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {versions.map((v) => {
          const lines = versionLines(v)
          return (
            <li key={v.id} data-testid="habit-history-row" className="min-h-10 space-y-1 px-3 py-2.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <time dateTime={v.validFrom} className="font-medium tabular-nums">
                  {versionDate(v.validFrom)}
                </time>
                {v.source === 'ricostruito' && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                    ricostruito da Life
                  </span>
                )}
                {v.source === 'import' && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    da import
                  </span>
                )}
              </div>
              {lines.length > 0 && (
                <ul className="space-y-0.5 text-slate-700 dark:text-slate-200">
                  {lines.map((l, i) => (
                    <li key={i} className="break-words">
                      {l}
                    </li>
                  ))}
                </ul>
              )}
              {v.note && <p className="break-words text-slate-500 italic dark:text-slate-400">“{v.note}”</p>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
