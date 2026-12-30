import { useCallback, useEffect, useMemo, useState } from 'react'
import type { EventPrefs } from '../../lib/db'
import { setFavouriteCategories } from '../../lib/eventMarksSync'
import {
  activeChip,
  effectiveSubs,
  lacksSubcategory,
  loadFilters,
  matchesQuery,
  matchesChip,
  matchesSubcategory,
  normalizeText,
  saveFilters,
  type DateChip,
  type DatePick,
} from './filters'
import { cleanFormats, matchesFormat, FORMAT_CHIPS } from './format'
import type { EventItem } from './types'
import { isManual } from './custom'
import { collapseRepeats } from './groups'
import { compareForYou } from './interestScore'
import { DEFAULT_SUBS, categoryOfSubcategory } from './subcategories'
import { DISTANCE_STEPS, outsideSourceCities, tooFarForCategory, withinMinutes } from './distance'
import {
  CATEGORIES,
  DEFAULT_CATEGORIES,
  compareInDay,
  groupByDay,
  inCategory,
  isLongRunning,
  isOngoingNow,
  isOver,
  isSpot,
  romeDate,
  savedGroups,
  seriesGroups,
  type DayGroup,
} from './model'
import { isPastEvent } from './marks'
import { markByEvent, type MarkedEvent } from './markState'
import { DEFAULT_ZONES, inZones, isSourceHome, zoneOf } from './zones'

export type View = 'all' | 'open' | 'saved' | 'went' | 'series'
export const PAGE = 60
/** The views picked in the filter panel (Salvati has its own chip above the list). */
export const isPanelView = (v: View) => v === 'open' || v === 'series' || v === 'went'
/** How far back the history view offers unlogged events (the file keeps only a few days). */
const RECENT_DAYS = 14

/** Add `id` to `list`, or remove it when present. Always returns a new array. */
export function toggleIn<T>(list: readonly T[], id: T): T[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

function byStart(a: EventItem, b: EventItem): number {
  return Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title)
}

function inCats(e: EventItem, cats: string[]): boolean {
  return cats.length === 0 || cats.some((c) => inCategory(e, c))
}

/** Count events per key: `keysOf` lists the keys one event counts towards, `pass` the filters that apply. */
function countBy(
  list: EventItem[],
  pass: (e: EventItem) => boolean,
  keysOf: (e: EventItem) => string[],
): Map<string, number> {
  const m = new Map<string, number>()
  for (const e of list) {
    if (!pass(e)) continue
    for (const k of keysOf(e)) m.set(k, (m.get(k) ?? 0) + 1)
  }
  return m
}

interface Options {
  /** Current clock (read once per mount/refresh by the page). */
  now: number
  /** Remembered filters are only written once the events file is there. */
  persist: boolean
  /**
   * "Ordina per te" (interestScore.ts): when given, each day of the All view
   * is ordered by this score first (highest first), then by the usual
   * compareInDay. null = the usual order, nothing is reordered.
   */
  scoreOf?: ((e: EventItem) => number) | null
}

/**
 * All the state and derived data behind the Events page filters: view,
 * search, date chip, category/area/city/"Come" selections, the remembered
 * selection, the sheet counts and the day groups. Pure logic, no JSX.
 */
export function useEventFilters(
  events: EventItem[],
  marked: readonly MarkedEvent[],
  prefs: EventPrefs | null | undefined,
  { now, persist, scoreOf = null }: Options,
) {
  const [view, setViewState] = useState<View>('all')
  // The last selection of this device (guarded localStorage); the search text and the date chip are not kept (a stale "Oggi" would come back on another day).
  const [initial] = useState(loadFilters)
  // null = "not touched": the favourites (if any) are the default filter.
  const [rawCats, setSelectedCats] = useState<string[] | null>(initial.cats)
  // The chip with the day it was picked: on another day (the page's `now`
  // moved on, see useEventsFile) it is simply no longer in effect.
  const [datePick, setDatePick] = useState<DatePick | null>(null)
  const dateChip = activeChip(datePick, now)
  const [rawFormats, setSelectedFormats] = useState<string[]>(initial.formats)
  const [showHidden, setShowHiddenState] = useState(initial.showHidden)
  const [maxMin, setMaxMin] = useState<number | null>(initial.maxMin)
  const [rawSubs, setSelectedSubs] = useState<string[] | null>(initial.subs)
  // Not remembered (like the search): every visit starts with Trento and Rovereto. null = default, [] = every zone.
  const [selectedZones, setSelectedZones] = useState<string[] | null>(null)
  const [query, setQueryState] = useState('')
  const [limit, setLimit] = useState(PAGE)

  const marks = useMemo(() => markByEvent(marked), [marked])
  const favourites = useMemo(() => prefs?.favouriteCategories ?? [], [prefs])

  // A remembered selection may name areas/categories/cities that no longer
  // exist: only the ones still present in the file count.
  const selectedCats = useMemo(
    () => (rawCats === null ? null : rawCats.filter((id) => CATEGORIES.some((c) => c.id === id))),
    [rawCats],
  )
  const selectedFormats = useMemo(() => cleanFormats(rawFormats), [rawFormats])

  useEffect(() => {
    if (!persist) return
    saveFilters({
      cats: selectedCats,
      formats: selectedFormats,
      showHidden,
      maxMin,
      subs: rawSubs,
    })
  }, [persist, selectedCats, selectedFormats, showHidden, maxMin, rawSubs])

  const nq = useMemo(() => normalizeText(query), [query])
  // Untouched = the favourites, or the default picks when there are none.
  const defaultCats = useMemo(() => (favourites.length > 0 ? favourites : [...DEFAULT_CATEGORIES]), [favourites])
  const activeCats = selectedCats ?? defaultCats
  const activeZones = useMemo(() => selectedZones ?? [...DEFAULT_ZONES], [selectedZones])
  // Zones narrow the main lists only: Saved and the history show what the owner marked.
  // Untouched, what is hand-added, curated (spot) or marked also stays, wherever it is.
  const passZone = useCallback(
    (e: EventItem) => {
      if (view === 'saved' || view === 'went') return true
      if (inZones(e, activeZones)) return true
      return selectedZones === null && (isManual(e) || isSpot(e) || isSourceHome(e) || marks.has(e.id))
    },
    [view, activeZones, selectedZones, marks],
  )
  // Subcategory picks only count while their category is selected.
  const selectedSubs = useMemo(() => effectiveSubs(rawSubs ?? DEFAULT_SUBS, activeCats), [rawSubs, activeCats])

  // Base list of the current view, before category/city filters.
  const base = useMemo(() => {
    if (view === 'saved') {
      const kept = marked.filter((m) => m.mark.state !== 'hidden').map((m) => m.event)
      const saved = [...new Map(kept.map((e) => [e.id, e])).values()]
      // Saved also holds everything the owner curates (hand-added + spot),
      // unless it is over or hidden.
      const ids = new Set(saved.map((e) => e.id))
      const mine = events.filter(
        (e) => (isManual(e) || isSpot(e)) && !ids.has(e.id) && !isOver(e, now) && marks.get(e.id)?.state !== 'hidden',
      )
      return [...saved, ...mine].sort(byStart)
    }
    if (view === 'went') {
      // The history: events the owner went to (kept for good), then the recent
      // ones still in events.json, so yesterday's can be logged with Go.
      const went = marked.filter((m) => m.mark.state === 'going' && isPastEvent(m.event, now)).map((m) => m.event)
      const ids = new Set(went.map((e) => e.id))
      const recent = events.filter(
        (e) =>
          !ids.has(e.id) &&
          isOver(e, now) &&
          !isLongRunning(e, now) &&
          marks.get(e.id)?.state !== 'hidden' &&
          now - Date.parse(e.end ?? e.start) < RECENT_DAYS * 86_400_000,
      )
      return [...went, ...recent]
    }
    return events.filter((e) => {
      if (isOver(e, now)) return false
      if (tooFarForCategory(e) && !isManual(e) && !isSpot(e)) return false
      if (outsideSourceCities(e) && !isManual(e) && !isSpot(e)) return false
      if (!showHidden && marks.get(e.id)?.state === 'hidden') return false
      if (view === 'open') return isOngoingNow(e, now)
      return true
    })
  }, [view, events, marked, marks, now, showHidden])

  // Date chip and search narrow the whole list, so the sheet counts follow them.
  const preZone = useMemo(
    () => base.filter((e) => (!dateChip || matchesChip(e, dateChip, now)) && matchesQuery(e, nq)),
    [base, dateChip, nq, now],
  )
  const scoped = useMemo(() => preZone.filter(passZone), [preZone, passZone])

  // Zone counts respect every filter except the zone one.
  const zoneCounts = useMemo(
    () =>
      countBy(
        preZone,
        (e) =>
          inCats(e, activeCats) &&
          matchesSubcategory(e, selectedSubs) &&
          matchesFormat(e, selectedFormats) &&
          (maxMin === null || withinMinutes(e, maxMin)),
        (e) => [zoneOf(e)],
      ),
    [preZone, activeCats, selectedSubs, selectedFormats, maxMin],
  )

  // Sheet counts: each one respects every filter except its own.
  // Events within each distance step (cumulative), respecting category and format.
  const distanceCounts = useMemo(() => {
    const pool = scoped.filter(
      (e) => inCats(e, activeCats) && matchesSubcategory(e, selectedSubs) && matchesFormat(e, selectedFormats),
    )
    return new Map<number, number>(DISTANCE_STEPS.map((m) => [m, pool.filter((e) => withinMinutes(e, m)).length]))
  }, [scoped, activeCats, selectedSubs, selectedFormats])

  // Category counts respect the area, city and format filters but not the category filter.
  const catCounts = useMemo(
    () =>
      countBy(
        scoped,
        (e) => matchesFormat(e, selectedFormats) && (maxMin === null || withinMinutes(e, maxMin)),
        (e) => CATEGORIES.filter((c) => inCategory(e, c.id)).map((c) => c.id),
      ),
    [scoped, selectedFormats, maxMin],
  )

  // Format counts respect every other filter (area, category, city) but not the format selection.
  const formatCounts = useMemo(
    () =>
      countBy(
        scoped,
        (e) =>
          inCats(e, activeCats) && matchesSubcategory(e, selectedSubs) && (maxMin === null || withinMinutes(e, maxMin)),
        (e) => FORMAT_CHIPS.filter((c) => e.tags.includes(c.id)).map((c) => c.id),
      ),
    [scoped, activeCats, selectedSubs, maxMin],
  )

  // Subcategory counts (by id) respect format and distance but not the subcategory filter itself.
  const subCounts = useMemo(
    () =>
      countBy(
        scoped,
        (e) => matchesFormat(e, selectedFormats) && (maxMin === null || withinMinutes(e, maxMin)),
        (e) => (e.subcategory ? [e.subcategory] : []),
      ),
    [scoped, selectedFormats, maxMin],
  )

  // Per category with an active subcategory filter: events hidden for lacking a subcategory.
  const noSubHidden = useMemo(() => {
    const cats = new Set(selectedSubs.map((id) => categoryOfSubcategory(id)).filter((c): c is string => c !== null))
    const m = new Map<string, number>()
    for (const c of cats) {
      const n = scoped.filter(
        (e) =>
          lacksSubcategory(e, c) && matchesFormat(e, selectedFormats) && (maxMin === null || withinMinutes(e, maxMin)),
      ).length
      m.set(c, n)
    }
    return m
  }, [scoped, selectedSubs, selectedFormats, maxMin])

  const catOrder = useMemo(() => {
    const ids = CATEGORIES.map((c) => c.id)
    const rank = (id: string) => (favourites.includes(id) ? 0 : 1)
    return ids.sort((a, b) => rank(a) - rank(b) || (catCounts.get(b) ?? 0) - (catCounts.get(a) ?? 0))
  }, [favourites, catCounts])

  // The favourites are only a default: a hand-added event (and everything in
  // spot ones in Saved) is never hidden by it (an explicit category choice still applies to it like to any event).
  const filtered = useMemo(
    () =>
      scoped.filter(
        (e) =>
          // What was called off is always told, whatever the filters say.
          (view === 'saved' && (e.cancelled || e.unlisted)) ||
          ((inCats(e, activeCats) ||
            // Exhibitions are no longer shown by default (owner, 2026-10-14); they stay one chip away.
            (selectedCats === null &&
              (isManual(e) ||
                (view === 'saved' && isSpot(e)) ||
                (view === 'went' && marks.get(e.id)?.state === 'going')))) &&
            matchesSubcategory(e, selectedSubs) &&
            matchesFormat(e, selectedFormats) &&
            (maxMin === null || withinMinutes(e, maxMin))),
      ),
    [scoped, activeCats, selectedCats, selectedSubs, selectedFormats, view, maxMin, marks],
  )

  // Flat, ordered list of groups; then cut to `limit` cards in total.
  const collapsed = useMemo(() => {
    const out: DayGroup[] = []
    if (view === 'all') {
      // Dated days first (grouped into weeks by the page); the long "Open now"
      // list goes last so it never fills the page and hides the weeks.
      const running = filtered
        .filter((e) => isLongRunning(e, now))
        .sort((a, b) => Date.parse(a.end ?? a.start) - Date.parse(b.end ?? b.start))
      const usual = compareInDay(defaultCats)
      out.push(
        ...groupByDay(
          filtered.filter((e) => !isLongRunning(e, now)),
          now,
          scoreOf ? compareForYou(scoreOf, usual) : usual,
        ),
      )
      if (running.length) out.push({ key: 'open-now', label: 'Aperti ora', events: running })
    } else if (view === 'series') {
      // Not through collapseRepeats: seriesGroups already builds one card per series.
      return seriesGroups(filtered, now)
    } else if (view === 'open') {
      const running = [...filtered].sort((a, b) => Date.parse(a.end ?? a.start) - Date.parse(b.end ?? b.start))
      if (running.length) out.push({ key: 'open-now', label: 'Aperti ora', events: running })
    } else if (view === 'went') {
      const done = filtered.filter((e) => marks.get(e.id)?.state === 'going').sort((a, b) => byStart(b, a))
      const recent = filtered.filter((e) => marks.get(e.id)?.state !== 'going').sort((a, b) => byStart(b, a))
      if (done.length) out.push({ key: 'past', label: 'Ci sei stato', events: done })
      if (recent.length) out.push({ key: 'recent', label: 'Recenti: tocca «Ci vado» per segnarli', events: recent })
    } else {
      out.push(...savedGroups(filtered, now))
    }
    // Repeats (3+ same title and city) become one row, only in the main view;
    // marked and hand-added events stay on their own. Paging counts a group once.
    return collapseRepeats(out, view === 'all', (e) => isManual(e) || marks.has(e.id))
  }, [filtered, view, now, marks, defaultCats, scoreOf])
  const groups = collapsed.days
  const repeats = collapsed.repeats

  const total = groups.reduce((n, g) => n + g.events.length, 0)
  const visibleGroups = useMemo(() => {
    let left = limit
    const out: DayGroup[] = []
    for (const g of groups) {
      if (left <= 0) break
      out.push({ ...g, events: g.events.slice(0, left) })
      left -= g.events.length
    }
    return out
  }, [groups, limit])

  const zonesTouched = selectedZones !== null
  const filtering = activeCats.length > 0 || selectedFormats.length > 0 || maxMin !== null || zonesTouched
  // Shown on the Filtri button: only what the owner changed, not the default categories.
  const filterCount =
    (selectedCats !== null && selectedCats.length > 0 ? 1 : 0) +
    (rawSubs !== null && selectedSubs.length > 0 ? 1 : 0) +
    selectedFormats.length +
    (maxMin !== null ? 1 : 0) +
    (zonesTouched ? 1 : 0) +
    (isPanelView(view) ? 1 : 0) +
    (dateChip === 'ending' ? 1 : 0) +
    (showHidden ? 1 : 0)

  // --- Toggles ---------------------------------------------------------------------

  const resetLimit = useCallback(() => setLimit(PAGE), [])
  const showMore = useCallback(() => setLimit((l) => l + PAGE), [])

  const setView = useCallback(
    (v: View) => {
      setViewState(v)
      resetLimit()
    },
    [resetLimit],
  )

  const setQuery = useCallback(
    (q: string) => {
      setQueryState(q)
      resetLimit()
    },
    [resetLimit],
  )

  const toggleDateChip = useCallback(
    (id: DateChip) => {
      setDatePick(dateChip === id ? null : { chip: id, day: romeDate(now) })
      resetLimit()
    },
    [dateChip, now, resetLimit],
  )

  const toggleCat = useCallback(
    (id: string) => {
      setSelectedCats((cur) => toggleIn(cur ?? defaultCats, id))
      resetLimit()
    },
    [defaultCats, resetLimit],
  )

  function toggleSub(id: string) {
    setSelectedSubs((cur) => toggleIn(cur ?? DEFAULT_SUBS, id))
    resetLimit()
  }

  function toggleFormat(id: string) {
    setSelectedFormats((cur) => toggleIn(cur, id))
    resetLimit()
  }

  function toggleZone(id: string) {
    setSelectedZones((cur) => toggleIn(cur ?? DEFAULT_ZONES, id))
    resetLimit()
  }

  /** Every zone (the empty list), or back to the default. */
  function setAllZones(all: boolean) {
    setSelectedZones(all ? [] : null)
    resetLimit()
  }

  /** Same step again clears the limit. */
  function toggleMaxMin(m: number) {
    setMaxMin((cur) => (cur === m ? null : m))
    resetLimit()
  }

  function setShowHidden(v: boolean) {
    setShowHiddenState(v)
    resetLimit()
  }

  function clearAll() {
    if (isPanelView(view)) setViewState('all')
    if (dateChip === 'ending') setDatePick(null)
    setSelectedFormats([])
    setSelectedCats([])
    setSelectedSubs([])
    setMaxMin(null)
    setSelectedZones(null)
    setShowHiddenState(false)
    resetLimit()
  }

  async function toggleFavourite(id: string) {
    await setFavouriteCategories(toggleIn(favourites, id))
  }

  return {
    filters: {
      view,
      query,
      nq,
      dateChip,
      showHidden,
      maxMin,
      selectedCats,
      selectedFormats,
      selectedSubs,
      activeCats,
      activeZones,
      zonesTouched,
      favourites,
      filtering,
      filterCount,
    },
    toggles: {
      setView,
      setQuery,
      toggleDateChip,
      toggleCat,
      toggleFormat,
      toggleSub,
      toggleMaxMin,
      toggleZone,
      setAllZones,
      setShowHidden,
      clearAll,
      toggleFavourite,
      showMore,
    },
    counts: { zoneCounts, distanceCounts, catCounts, formatCounts, subCounts, noSubHidden, catOrder },
    groups: { all: groups, visibleGroups, total, limit, repeats },
    marks,
  }
}
