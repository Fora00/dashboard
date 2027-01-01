import { SOLO_PAGE } from '../../lib/soloPage'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { EventPrefs } from '../../lib/db'
import { setFavouriteCategories } from '../../lib/eventMarksSync'
import { useListParams, useSearchText } from '../../lib/listState'
import {
  activeChip,
  chipFromParam,
  chipToParam,
  effectiveSubs,
  lacksSubcategory,
  loadFilters,
  matchesQuery,
  matchesChip,
  matchesRange,
  matchesSubcategory,
  normalizeText,
  saveFilters,
  weekRange,
  type DateChip,
} from './filters'
import { cleanFormats, matchesFormat, FORMAT_CHIPS } from './format'
import type { EventItem } from './types'
import { isManual } from './custom'
import { collapseRepeats } from './groups'
import { compareForYou } from './interestScore'
import { categoryOfSubcategory, defaultSubs } from './subcategories'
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
  listingDay,
  localDay,
  romeDate,
  savedGroups,
  seriesGroups,
  startedRank,
  type DayGroup,
} from './model'
import { endedRecently } from './recent'
import { markByEvent, type MarkedEvent } from './markState'
import { DEFAULT_ZONES, ZONES, inZones, isSourceHome, zoneOf } from './zones'

const VIEWS = ['all', 'week', 'open', 'saved', 'went', 'series'] as const
export type View = (typeof VIEWS)[number]
export const PAGE = 60
/** The views picked in the filter panel (Settimana and Salvati have their own chip above the list). */
export const isPanelView = (v: View) => v === 'open' || v === 'series' || v === 'went'
/** `z` in the URL when every zone is shown. */
const ALL_ZONES = 'tutte'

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
  /** Ended events the file no longer has (recent.ts), for "Già stato". */
  past?: readonly EventItem[]
  /** "Nuovi": narrows the lists of events (never Salvati and Già stato). */
  only?: ((e: EventItem) => boolean) | null
  /**
   * "Ordina per te" (interestScore.ts): when given, each day of the All view
   * is ordered by this score first (highest first), then by the usual
   * compareInDay. null = the usual order, nothing is reordered.
   */
  scoreOf?: ((e: EventItem) => number) | null
}

const NONE: readonly EventItem[] = []

/**
 * All the state and derived data behind the Events page filters: view,
 * search, date chip, category/area/city/"Come" selections, the remembered
 * selection, the sheet counts and the day groups. Pure logic, no JSX.
 * View, search, chip and zones are in the URL (`v`, `q`, `d`, `z`), so coming
 * back from another page finds the list as it was; the rest is remembered on
 * the device. What the owner added, saved or goes to is never filtered out.
 */
export function useEventFilters(
  events: EventItem[],
  marked: readonly MarkedEvent[],
  prefs: EventPrefs | null | undefined,
  { now, persist, past = NONE, only = null, scoreOf = null }: Options,
) {
  const [params, setParams] = useListParams()
  const view = VIEWS.find((v) => v === params.get('v')) ?? 'all'
  // The last selection of this device (guarded localStorage).
  const [initial] = useState(loadFilters)
  // null = "not touched": the favourites (if any) are the default filter.
  const [rawCats, setSelectedCats] = useState<string[] | null>(initial.cats)
  // The chip with the day it was picked: on another day (the page's `now`
  // moved on, see useEventsFile) it is simply no longer in effect.
  const dateChip = activeChip(chipFromParam(params.get('d')), now)
  const [rawFormats, setSelectedFormats] = useState<string[]>(initial.formats)
  const [showHidden, setShowHiddenState] = useState(initial.showHidden)
  const [maxMin, setMaxMin] = useState<number | null>(initial.maxMin)
  const [rawSubs, setSelectedSubs] = useState<string[] | null>(initial.subs)
  // Every visit starts with Trento and Rovereto. null = default, [] = every zone.
  const zoneParam = params.get('z')
  const selectedZones = useMemo(
    () =>
      zoneParam === null
        ? null
        : zoneParam === ALL_ZONES
          ? []
          : zoneParam.split(',').filter((id) => ZONES.some((z) => z.id === id)),
    [zoneParam],
  )
  const [query, setQueryText] = useSearchText(params.get('q') ?? '')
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
  const defaultCats = useMemo(() => {
    const cats = favourites.filter((id) => categoryOfSubcategory(id) === null)
    return cats.length > 0 ? cats : [...DEFAULT_CATEGORIES]
  }, [favourites])
  const untouchedSubs = useMemo(() => defaultSubs(favourites), [favourites])
  const activeCats = selectedCats ?? defaultCats
  const activeZones = useMemo(() => selectedZones ?? [...DEFAULT_ZONES], [selectedZones])
  /** Added, saved or "Ci vado": the owner's own, never filtered out. */
  const kept = useCallback(
    (e: EventItem) => {
      const state = marks.get(e.id)?.state
      return isManual(e) || state === 'saved' || state === 'going'
    },
    [marks],
  )
  // While a search is typed it looks everywhere: zone, distance and category don't count.
  const searching = nq !== ''
  // Untouched, the zones also let through what is curated (spot) or marked, wherever it is.
  const passZone = useCallback(
    (e: EventItem) => {
      if (searching || view === 'saved' || kept(e) || inZones(e, activeZones)) return true
      return selectedZones === null && (isSpot(e) || isSourceHome(e) || marks.has(e.id))
    },
    [searching, view, kept, activeZones, selectedZones, marks],
  )
  // Subcategory picks only count while their category is selected.
  const selectedSubs = useMemo(
    () => effectiveSubs(rawSubs ?? untouchedSubs, activeCats),
    [rawSubs, untouchedSubs, activeCats],
  )

  // Base list of the current view, before category/city filters.
  const base = useMemo(() => {
    if (view === 'saved') {
      const kept = marked.filter((m) => m.mark.state !== 'hidden').map((m) => m.event)
      const saved = [...new Map(kept.map((e) => [e.id, e])).values()]
      // Saved also holds everything the owner curates (hand-added + spot),
      // unless it is over or hidden. In a solo app only the visitor's own: nobody saved the curated ones.
      const ids = new Set(saved.map((e) => e.id))
      const mine = events.filter(
        (e) =>
          (isManual(e) || (isSpot(e) && !SOLO_PAGE)) &&
          !ids.has(e.id) &&
          !isOver(e, now) &&
          marks.get(e.id)?.state !== 'hidden',
      )
      return [...saved, ...mine].sort(byStart)
    }
    if (view === 'went') {
      // The history: events the owner went to (kept for good) or that have started and are still on (an
      // exhibition), then the ones that ended lately, so yesterday's can be logged with "Ci vado".
      const today = romeDate(now)
      const begun = (e: EventItem) => (e.allDay ? localDay(e.start) <= today : Date.parse(e.start) <= now)
      const went = marked
        .filter((m) => m.mark.state === 'going' && !m.event.cancelled && begun(m.event))
        .map((m) => m.event)
      const ids = new Set(went.map((e) => e.id))
      const recent = [...events, ...past].filter(
        (e) => !ids.has(e.id) && endedRecently(e, now) && marks.get(e.id)?.state !== 'hidden',
      )
      return [...went, ...recent]
    }
    const week = weekRange(now)
    return events.filter((e) => {
      if (isOver(e, now)) return false
      if (only && !only(e)) return false
      const own = kept(e)
      if (!searching && !own && !isSpot(e) && (tooFarForCategory(e) || outsideSourceCities(e))) return false
      if (!showHidden && marks.get(e.id)?.state === 'hidden') return false
      if (view === 'open') return isOngoingNow(e, now)
      // The short list: what happens in these seven days, not the runs that are simply open.
      if (view === 'week') return matchesRange(e, week, now) && (own || !isLongRunning(e, now))
      return true
    })
  }, [view, events, past, only, marked, marks, now, showHidden, kept, searching])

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

  const filtered = useMemo(
    () =>
      scoped.filter((e) => {
        // Salvati holds only the owner's own and curated events: nothing hides them but the search and the date chip.
        if (view === 'saved' || kept(e)) return true
        if (!matchesFormat(e, selectedFormats)) return false
        if (searching) return true
        return (
          inCats(e, activeCats) && matchesSubcategory(e, selectedSubs) && (maxMin === null || withinMinutes(e, maxMin))
        )
      }),
    [scoped, activeCats, selectedSubs, selectedFormats, view, maxMin, kept, searching],
  )

  // Flat, ordered list of groups; then cut to `limit` cards in total.
  const collapsed = useMemo(() => {
    const out: DayGroup[] = []
    if (view === 'all' || view === 'week') {
      // Dated days first (grouped into weeks by the page); the long "Open now"
      // list goes last so it never fills the page and hides the weeks.
      const running = filtered
        .filter((e) => isLongRunning(e, now))
        .sort((a, b) => Date.parse(a.end ?? a.start) - Date.parse(b.end ?? b.start))
      const today = romeDate(now)
      const usual = compareInDay(defaultCats)
      const byTaste = scoreOf ? compareForYou(scoreOf, usual) : usual
      // Today, what has not started yet comes before everything else.
      const started = (e: EventItem) => (listingDay(e, now) === today ? startedRank(e, now) : 0)
      // The short list: the owner's own first, then what is near.
      const own = (e: EventItem) => (view === 'week' && !kept(e) ? 1 : 0)
      const far = (e: EventItem) => (view === 'week' && !inZones(e, DEFAULT_ZONES) ? 1 : 0)
      out.push(
        ...groupByDay(
          filtered.filter((e) => !isLongRunning(e, now)),
          now,
          (a, b) => own(a) - own(b) || started(a) - started(b) || far(a) - far(b) || byTaste(a, b),
        ),
      )
      if (running.length)
        out.push({ key: 'open-now', label: view === 'week' ? 'I tuoi, aperti ora' : 'Aperti ora', events: running })
    } else if (view === 'series') {
      // Not through collapseRepeats: seriesGroups already builds one card per series.
      return seriesGroups(filtered, now)
    } else if (view === 'open') {
      const running = [...filtered].sort((a, b) => Date.parse(a.end ?? a.start) - Date.parse(b.end ?? b.start))
      if (running.length) out.push({ key: 'open-now', label: 'Aperti ora', events: running })
    } else if (view === 'went') {
      const newest = (list: EventItem[]) => list.sort((a, b) => byStart(b, a))
      const mine = filtered.filter((e) => marks.get(e.id)?.state === 'going')
      const recent = newest(filtered.filter((e) => marks.get(e.id)?.state !== 'going'))
      const done = newest(mine.filter((e) => isOver(e, now)))
      const still = newest(mine.filter((e) => !isOver(e, now)))
      if (still.length) out.push({ key: 'open-now', label: '«Ci vado» già iniziati, ancora aperti', events: still })
      if (done.length) out.push({ key: 'past', label: 'Ci sei stato', events: done })
      if (recent.length) out.push({ key: 'recent', label: 'Recenti: tocca «Ci vado» per segnarli', events: recent })
    } else {
      out.push(...savedGroups(filtered, now))
    }
    // Repeats (3+ same title and city) become one row, only in the main view;
    // marked and hand-added events stay on their own. Paging counts a group once.
    return collapseRepeats(out, view === 'all' || view === 'week', (e) => isManual(e) || marks.has(e.id))
  }, [filtered, view, now, marks, kept, defaultCats, scoreOf])
  const groups = collapsed.days
  const repeats = collapsed.repeats

  const total = groups.reduce((n, g) => n + g.events.length, 0)
  // The short list is never cut: seven days, a few events each.
  const shownLimit = view === 'week' ? total : limit
  const visibleGroups = useMemo(() => {
    let left = shownLimit
    const out: DayGroup[] = []
    for (const g of groups) {
      if (left <= 0) break
      out.push({ ...g, events: g.events.slice(0, left) })
      left -= g.events.length
    }
    return out
  }, [groups, shownLimit])

  const zonesTouched = selectedZones !== null
  // Shown on the Filtri button: only what the owner changed, not the default categories.
  const filterCount =
    (selectedCats !== null ? 1 : 0) +
    (rawSubs !== null ? 1 : 0) +
    selectedFormats.length +
    (maxMin !== null ? 1 : 0) +
    (zonesTouched ? 1 : 0) +
    (isPanelView(view) ? 1 : 0) +
    (dateChip === 'ending' ? 1 : 0) +
    (showHidden ? 1 : 0)

  // --- Toggles ---------------------------------------------------------------------

  const resetLimit = useCallback(() => setLimit(PAGE), [])
  const showMore = useCallback(() => setLimit((l) => l + PAGE), [])

  /** Salvati, Già stato and Settimana have their own dates: a chip picked before does not narrow them. */
  function setView(v: View) {
    const ownDates = v === 'saved' || v === 'went' || v === 'week'
    setParams({ v: v === 'all' ? null : v, ...(ownDates ? { d: null } : {}) })
    resetLimit()
  }

  function setQuery(q: string) {
    setQueryText(q)
    setParams({ q })
    resetLimit()
  }

  function toggleDateChip(id: DateChip) {
    setParams({
      d: dateChip === id ? null : chipToParam({ chip: id, day: romeDate(now) }),
      ...(view === 'went' || view === 'week' ? { v: null } : {}),
    })
    resetLimit()
  }

  const toggleCat = useCallback(
    (id: string) => {
      setSelectedCats((cur) => toggleIn(cur ?? defaultCats, id))
      resetLimit()
    },
    [defaultCats, resetLimit],
  )

  function toggleSub(id: string) {
    setSelectedSubs((cur) => toggleIn(cur ?? untouchedSubs, id))
    resetLimit()
  }

  function toggleFormat(id: string) {
    setSelectedFormats((cur) => toggleIn(cur, id))
    resetLimit()
  }

  function toggleZone(id: string) {
    const next = toggleIn(selectedZones ?? DEFAULT_ZONES, id)
    setParams({ z: next.join(',') || ALL_ZONES })
    resetLimit()
  }

  /** Every zone (the empty list), or back to the default. */
  function setAllZones(all: boolean) {
    setParams({ z: all ? ALL_ZONES : null })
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

  /** Back to the starting defaults (null = "not touched"), not to "everything". */
  function clearAll() {
    setParams({
      z: null,
      ...(isPanelView(view) ? { v: null } : {}),
      ...(dateChip === 'ending' ? { d: null } : {}),
    })
    setSelectedFormats([])
    setSelectedCats(null)
    setSelectedSubs(null)
    setMaxMin(null)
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
      selectedFormats,
      selectedSubs,
      activeCats,
      activeZones,
      zonesTouched,
      favourites,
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
    groups: { all: groups, visibleGroups, total, limit: shownLimit, repeats },
    marks,
  }
}
