import type { ReactNode } from 'react'
import type { Habit } from '../../lib/db'
import { habitLog, versionDate, type HabitLogEntry } from './habitVersions'

const time = (at: number) => new Date(at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })

/** One saved change: its head (the date, or what the caller gives), time, lines, note and where it came from. */
export function HabitLogBody({ entry: e, head }: { entry: HabitLogEntry; head?: ReactNode }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {head ?? (
          <time dateTime={e.day} className="font-medium tabular-nums">
            {versionDate(e.day)}
          </time>
        )}
        {e.at !== undefined && (
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{time(e.at)}</span>
        )}
        {e.source === 'ricostruito' && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            ricostruito da Life
          </span>
        )}
        {e.source === 'import' && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            da import
          </span>
        )}
      </div>
      {e.lines.length > 0 && (
        <ul className="space-y-0.5 text-slate-700 dark:text-slate-200">
          {e.lines.map((l, i) => (
            <li key={i} className="break-words">
              {l}
            </li>
          ))}
        </ul>
      )}
      {e.note && <p className="break-words text-slate-500 italic dark:text-slate-400">“{e.note}”</p>}
    </>
  )
}

/** Since when the changes are kept: shown wherever a habit is older than its history. */
export function HabitLogSince() {
  return (
    <>Le modifiche sono registrate dal 14/12/2026; ciclo, verdetto, engine, perché, con chi e ancora dal 22/12/2026.</>
  )
}

/**
 * "Storico" (HB-AUTO B2; collapsible and complete, owner 2026-12-23): every change made to the habit itself,
 * newest first, never its check-offs. One row per save: the day and time, its lines, the note, and where it
 * came from. Read-only: rows are written by the habit writers and the habit-history import. Always there: a
 * habit older than the history starts from its creation, with a line saying since when changes are kept.
 */
export function HabitHistory({ habit }: { habit: Habit }) {
  const { entries, partial } = habitLog(habit)
  return (
    <details data-testid="habit-history" className="group rounded-lg border border-slate-200 dark:border-slate-800">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition-transform group-open:rotate-90">
          ›
        </span>
        <span className="font-medium">🕘 Storico</span>
        <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
          ultima modifica {versionDate(entries[0]!.day)}
        </span>
      </summary>
      <ol className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {entries.map((e) => (
          <li key={e.id} data-testid="habit-history-row" className="min-h-10 space-y-1 px-3 py-2.5 text-sm">
            <HabitLogBody entry={e} />
          </li>
        ))}
      </ol>
      {partial && (
        <p className="border-t border-slate-200 px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400 dark:border-slate-800">
          <HabitLogSince />
        </p>
      )}
    </details>
  )
}
