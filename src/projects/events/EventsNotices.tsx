import { EmptyState } from '../../components/EmptyState'
import { FOCUS_RING } from '../../components/focus'
import { formatDate } from '../../lib/dates'
import { relativeTime } from './model'
import { STUCK_DAYS, stuckSources } from './stuckSources'
import type { EventsFile } from './types'
import type { View } from './useEventFilters'
import type { FetchState } from './refresh'

/** "Offline: copia del …", marked events that were called off, and the failed sources, above the list. */
export function EventsNotices({
  file,
  offline,
  fetchedAt,
  now,
  showSources,
  calledOff,
  onShowCalledOff,
}: {
  file: EventsFile | undefined
  offline: boolean
  fetchedAt: number
  now: number
  /** The failed sources, opened from the ⋯ menu. */
  showSources: boolean
  /** Saved / going events cancelled or no longer listed (0 = say nothing). */
  calledOff: number
  onShowCalledOff: () => void
}) {
  const failed = file?.sources.filter((s) => !s.ok) ?? []
  const stuck = file ? stuckSources(file) : []
  return (
    <>
      {file && offline && (
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Offline: copia del {formatDate(fetchedAt, undefined, 'it-IT')}
        </p>
      )}
      {calledOff > 0 && (
        <button
          type="button"
          onClick={onShowCalledOff}
          className={`mb-3 flex min-h-10 w-full items-center rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-left text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200 ${FOCUS_RING}`}
        >
          ⚠️ {calledOff === 1 ? '1 evento segnato è annullato' : `${calledOff} eventi segnati sono annullati`} o non più
          in elenco · Mostra
        </button>
      )}
      {!showSources && stuck.length > 0 && (
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400" data-testid="events-stuck-sources">
          Da più di {STUCK_DAYS} giorni senza aggiornamenti: {stuck.map((s) => s.name).join(', ')}.
        </p>
      )}
      {showSources && failed.length > 0 && (
        <div className="mb-3 text-xs text-slate-500 dark:text-slate-400" data-testid="events-failed-sources">
          <p>Fonti non aggiornate: si vedono i loro ultimi eventi.</p>
          <ul className="mt-1 space-y-0.5">
            {failed.map((x) => (
              <li key={x.id}>
                {x.name}: {x.error ?? 'errore'}
                {x.lastSuccess ? ` (ultimo aggiornamento riuscito ${relativeTime(x.lastSuccess, now)})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

/** The list's empty state, per view. */
export function EventsListEmpty({ view, narrowed, searching }: { view: View; narrowed: boolean; searching: boolean }) {
  if (searching)
    return (
      <EmptyState
        emoji="🔎"
        title="Nessun evento trovato"
        hint="La ricerca guarda già in tutte le zone e le categorie: prova un’altra parola."
      />
    )
  return (
    <EmptyState
      emoji={view === 'saved' ? '☆' : view === 'went' ? '✅' : view === 'series' ? '🔁' : '🔎'}
      title={
        view === 'saved'
          ? 'Ancora niente di salvato'
          : view === 'went'
            ? 'Ancora niente di segnato'
            : view === 'series'
              ? 'Niente che si ripete'
              : 'Nessun evento trovato'
      }
      hint={
        view === 'saved'
          ? 'Tocca ★ su un evento per tenerlo qui.'
          : view === 'went'
            ? 'Gli eventi con «Ci vado» restano qui quando sono finiti.'
            : view === 'series'
              ? 'Le attività settimanali e mensili arrivano con il prossimo aggiornamento, o quando i filtri le lasciano passare.'
              : view === 'week'
                ? 'Niente nei prossimi sette giorni con questi filtri.'
                : narrowed
                  ? 'Prova ad azzerare i filtri.'
                  : 'Per ora niente da mostrare.'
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
        title="Nessun file di eventi"
        hint="In sviluppo lancia una volta `npm run events:crawl`. Nella versione pubblicata gli eventi si caricano quando sei online."
      />
    )
  }
  return (
    <EmptyState
      emoji="📡"
      title="Gli eventi si caricano quando sei online"
      hint="Su questo dispositivo non c’è ancora niente. Connettiti una volta e resteranno anche offline. I tuoi eventi (＋) funzionano già offline."
    />
  )
}
