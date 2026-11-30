import { useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { formatDate } from '../../lib/dates'
import { relativeTime } from './model'
import type { EventsFile } from './types'
import type { View } from './useEventFilters'
import type { FetchState } from './useEventsFile'

/** "Offline — showing copy from …" and the failed sources, above the list. */
export function EventsNotices({
  file,
  offline,
  fetchedAt,
  now,
}: {
  file: EventsFile | undefined
  offline: boolean
  fetchedAt: number
  now: number
}) {
  const [showSources, setShowSources] = useState(false)
  const failed = file?.sources.filter((s) => !s.ok) ?? []
  return (
    <>
      {file && offline && (
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Offline — showing copy from {formatDate(fetchedAt, undefined, 'it-IT')}
        </p>
      )}
      {failed.length > 0 && (
        <div className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setShowSources((v) => !v)}
            aria-expanded={showSources}
            className="min-h-10 text-left underline"
          >
            {failed.length} {failed.length === 1 ? 'source' : 'sources'} failed — showing their last events
          </button>
          {showSources && (
            <ul className="mt-1 space-y-0.5">
              {failed.map((s) => (
                <li key={s.id}>
                  {s.name}: {s.error ?? 'error'}
                  {s.lastSuccess ? ` (last ok ${relativeTime(s.lastSuccess, now)})` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}

/** The list's empty state, per view. */
export function EventsListEmpty({ view, narrowed }: { view: View; narrowed: boolean }) {
  return (
    <EmptyState
      emoji={view === 'saved' ? '☆' : view === 'went' ? '✅' : view === 'series' ? '🔁' : '🔎'}
      title={
        view === 'saved'
          ? 'Nothing saved yet'
          : view === 'went'
            ? 'Nothing logged yet'
            : view === 'series'
              ? 'Nothing repeats yet'
              : 'No events match'
      }
      hint={
        view === 'saved'
          ? 'Open an event and tap Save to keep it here.'
          : view === 'went'
            ? 'Events you tap Go on are kept here once they are over.'
            : view === 'series'
              ? 'Weekly and monthly activities show here after the next daily update, or when the filters let them through.'
              : narrowed
                ? 'Try clearing the filters.'
                : 'Nothing to show right now.'
      }
    />
  )
}

/** No events.json and no hand-added events: why, and what to do. */
export function EventsNoFile({ fetchState }: { fetchState: FetchState }) {
  if (fetchState === 'missing') {
    return (
      <EmptyState
        emoji="📍"
        title="No events file found"
        hint="In dev, run `npm run events:crawl` once to create it. When deployed, events load when you are online."
      />
    )
  }
  return (
    <EmptyState
      emoji="📡"
      title="Events load when you are online"
      hint="Nothing is saved on this device yet. Connect once and they will be kept for offline use. Your own events (＋ Add) work offline."
    />
  )
}
