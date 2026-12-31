import type { RefObject } from 'react'
import { Kbd } from '../../components/Kbd'
import { Chip } from '../../components/Chip'
import { FOCUS_RING_INSET } from '../../components/focus'
import { DATE_CHIPS } from './filters'
import type { useEventFilters } from './useEventFilters'

type Filters = ReturnType<typeof useEventFilters>['filters']
type Toggles = ReturnType<typeof useEventFilters>['toggles']

/**
 * On top of the list, two rows (UR1, 2026-12-23): search (with Filtri beside it where there is no room for the rail) and
 * the quick chips Oggi / Domani / Weekend / Settimana / Salvati. Everything else (distance, zone, In scadenza, Aperti ora, Si
 * ripete, Già stato) is in the filter panel.
 */
export function EventsControls({
  filters: { view, query, dateChip, filterCount },
  toggles,
  savedCount,
  searchRef,
  newCount,
  newOnly,
  onToggleNew,
  onOpenFilters,
}: {
  filters: Filters
  toggles: Toggles
  savedCount: number
  searchRef: RefObject<HTMLInputElement | null>
  newCount: number
  newOnly: boolean
  onToggleNew: () => void
  onOpenFilters: () => void
}) {
  return (
    <div className="mb-3 space-y-2">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            ref={searchRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Cerca eventi"
            placeholder="Cerca titolo, luogo, città…"
            value={query}
            onChange={(e) => toggles.setQuery(e.target.value)}
            className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white pr-10 pl-3 text-base text-slate-900 placeholder:text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100 dark:placeholder:text-slate-400"
          />
          {!query && <Kbd>/</Kbd>}
          <button
            type="button"
            aria-label="Cancella la ricerca"
            onClick={() => toggles.setQuery('')}
            className={`absolute top-0 right-0 flex size-10 items-center justify-center text-slate-500 dark:text-slate-400 ${FOCUS_RING_INSET} ${
              query ? '' : 'invisible'
            }`}
          >
            ✕
          </button>
        </div>
        {/* The rail takes over from 60rem of EventsWideLayout's container; elsewhere there is no container to match. */}
        <Chip
          toggle={false}
          active={filterCount > 0}
          onClick={onOpenFilters}
          className="shrink-0 @min-[60rem]/events:hidden"
        >
          Filtri{filterCount ? ` · ${filterCount}` : ''}
        </Chip>
      </div>
      <div className="-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
        <div role="group" aria-label="Mostra" className="flex w-max gap-2">
          {DATE_CHIPS.filter((c) => c.id !== 'ending').map(({ id, label }) => (
            <Chip key={id} active={dateChip === id} onClick={() => toggles.toggleDateChip(id)}>
              {label}
            </Chip>
          ))}
          <Chip
            active={view === 'week'}
            onClick={() => toggles.setView(view === 'week' ? 'all' : 'week')}
            title="I prossimi sette giorni, in breve"
          >
            Settimana
          </Chip>
          <Chip active={view === 'saved'} onClick={() => toggles.setView(view === 'saved' ? 'all' : 'saved')}>
            ★ Salvati{savedCount ? ` · ${savedCount}` : ''}
          </Chip>
          {newCount > 0 && (
            <Chip active={newOnly} count={newCount} onClick={onToggleNew} title="Dall'ultima visita">
              Nuovi
            </Chip>
          )}
        </div>
      </div>
    </div>
  )
}
