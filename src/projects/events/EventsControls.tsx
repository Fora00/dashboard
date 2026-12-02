import type { RefObject } from 'react'
import type { EventMark } from '../../lib/db'
import { Kbd } from '../../components/Kbd'
import { Chip } from '../../components/Chip'
import { FOCUS_RING_INSET } from '../../components/focus'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { DATE_CHIPS } from './filters'
import { NEAR_MINUTES, minutesLabel } from './distance'
import { formatLabel } from './format'
import { isPastEvent } from './marks'
import { categoryLabel } from './model'
import { subLabel } from './subcategories'
import { zoneLabel } from './zones'
import type { useEventFilters, View } from './useEventFilters'

type Filters = ReturnType<typeof useEventFilters>['filters']
type Toggles = ReturnType<typeof useEventFilters>['toggles']

/** View tabs, search, date chips: on top of the list in both layouts. */
export function EventsControls({
  filters: { view, query, dateChip },
  toggles,
  marksRaw,
  now,
  searchRef,
  newCount,
  newOnly,
  onToggleNew,
}: {
  filters: Filters
  toggles: Toggles
  marksRaw: readonly EventMark[]
  now: number
  searchRef: RefObject<HTMLInputElement | null>
  newCount: number
  newOnly: boolean
  onToggleNew: () => void
}) {
  const savedCount = marksRaw.filter((m) => m.state !== 'hidden').length
  const wentCount = marksRaw.filter((m) => m.state === 'going' && isPastEvent(m.event, now)).length
  const VIEW_OPTIONS: { id: View; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'open', label: 'Open now' },
    { id: 'series', label: 'Si ripete' },
    { id: 'saved', label: `Saved${savedCount ? ` (${savedCount})` : ''}` },
    { id: 'went', label: `Been${wentCount ? ` (${wentCount})` : ''}` },
  ]
  return (
    <>
      <SegmentedTabs
        kind="choice"
        variant="chips"
        label="View"
        className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-5"
        options={VIEW_OPTIONS}
        value={view}
        onChange={toggles.setView}
      />

      <div className="relative mb-2">
        <input
          ref={searchRef}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Search events"
          placeholder="Search title, venue, city…"
          value={query}
          onChange={(e) => toggles.setQuery(e.target.value)}
          className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white pr-10 pl-3 text-base text-slate-900 placeholder:text-slate-500 dark:placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100"
        />
        {!query && <Kbd>/</Kbd>}
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => toggles.setQuery('')}
          className={`absolute top-0 right-0 flex size-10 items-center justify-center text-slate-500 dark:text-slate-400 ${FOCUS_RING_INSET} ${
            query ? '' : 'invisible'
          }`}
        >
          ✕
        </button>
      </div>

      <div className="mb-2 grid grid-cols-[1fr_1fr_1fr_1.4fr] gap-2">
        {DATE_CHIPS.map(({ id, label }) => (
          <Chip key={id} active={dateChip === id} onClick={() => toggles.toggleDateChip(id)}>
            {label}
          </Chip>
        ))}
        {newCount > 0 && (
          <Chip active={newOnly} count={newCount} onClick={onToggleNew} className="col-span-4">
            New since last visit
          </Chip>
        )}
      </div>
    </>
  )
}

/** The phone layout's scrolling chip row: zones, distance, Filters, and every active filter with its ✕. */
export function ActiveFilterChips({
  filters: {
    activeZones,
    zonesTouched,
    maxMin,
    filterCount,
    activeCats,
    selectedSubs,
    selectedFormats,
    filtering,
    selectedCats,
  },
  toggles,
  onOpenSheet,
  forYou,
}: {
  filters: Filters
  toggles: Toggles
  onOpenSheet: () => void
  /** "Ordina per te" (only once enough signals exist): one tap turns the order and the fold off and on. */
  forYou?: { on: boolean; onChange: (on: boolean) => void } | undefined
}) {
  return (
    <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-1">
      <div className="flex w-max items-center gap-2">
        {forYou && (
          <Chip active={forYou.on} onClick={() => forYou.onChange(!forYou.on)} title="Ordina per te">
            Per te
          </Chip>
        )}
        <Chip toggle={false} active={zonesTouched} onClick={onOpenSheet}>
          📍{' '}
          {activeZones.length === 0
            ? 'Tutte le zone'
            : activeZones.length > 2
              ? `${activeZones.length} zone`
              : activeZones.map(zoneLabel).join(' + ')}
        </Chip>
        <Chip active={maxMin !== null} onClick={() => toggles.toggleMaxMin(maxMin ?? NEAR_MINUTES)}>
          {maxMin === null ? `Vicino · ${NEAR_MINUTES} min` : `Entro ${minutesLabel(maxMin)} ✕`}
        </Chip>
        <Chip toggle={false} active={filterCount > 0} onClick={onOpenSheet}>
          Filters{filterCount ? ` · ${filterCount}` : ''}
        </Chip>
        {activeCats.map((id) => (
          <Chip
            key={`c-${id}`}
            toggle={false}
            active={false}
            aria-label={`Remove filter ${categoryLabel(id)}`}
            onClick={() => toggles.toggleCat(id)}
          >
            {categoryLabel(id)} ✕
          </Chip>
        ))}
        {selectedSubs.map((id) => (
          <Chip
            key={`s-${id}`}
            toggle={false}
            active={false}
            aria-label={`Remove filter ${subLabel(id)}`}
            onClick={() => toggles.toggleSub(id)}
          >
            {subLabel(id)} ✕
          </Chip>
        ))}
        {selectedFormats.map((id) => (
          <Chip
            key={`f-${id}`}
            toggle={false}
            active={false}
            aria-label={`Remove filter ${formatLabel(id)}`}
            onClick={() => toggles.toggleFormat(id)}
          >
            {formatLabel(id)} ✕
          </Chip>
        ))}
        {(filtering || selectedCats !== null) && (
          <Chip toggle={false} active={false} onClick={toggles.clearAll} className="underline">
            Clear
          </Chip>
        )}
      </div>
    </div>
  )
}
