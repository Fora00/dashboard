import type { EventItem } from './types'
import { cleanFormats } from './format'
import { addDaysUtc } from '../../lib/dates'
import { readJSON, writeJSON } from '../../lib/safeStorage'
import { DISTANCE_STEPS } from './distance'
import { categoryOf, happensBetween, listingDay, localDay, realDates, romeDate, isSparseSeries } from './model'
import { categoryOfSubcategory } from './subcategories'
import { normalize } from '../../lib/fuzzy'

// Pure helpers for the events quick filters (date chips, text search) and the
// per-device memory of the last selection. No React.

// --- Text search -----------------------------------------------------------------

/** Lowercase, accent-free, trimmed: "Caffè " -> "caffe". */
export function normalizeText(s: string): string {
  return normalize(s).trim()
}

const HAYSTACK = new WeakMap<EventItem, string>()

function haystack(e: EventItem): string {
  let h = HAYSTACK.get(e)
  if (h === undefined) {
    h = normalizeText([e.title, e.venue, e.city, e.summary].filter(Boolean).join(' \n '))
    HAYSTACK.set(e, h)
  }
  return h
}

/** Every word of the (already normalised) query must appear in title/venue/city/summary. */
export function matchesQuery(e: EventItem, query: string): boolean {
  if (!query) return true
  const h = haystack(e)
  return query.split(/\s+/).every((w) => h.includes(w))
}

// --- Date chips ------------------------------------------------------------------

export type DateChip = 'today' | 'tomorrow' | 'weekend' | 'ending'
/** "In scadenza": a multi-day event already running whose last day is within this many days. */
export const ENDING_DAYS = 10
export const DATE_CHIPS: { id: DateChip; label: string }[] = [
  { id: 'today', label: 'Oggi' },
  { id: 'tomorrow', label: 'Domani' },
  { id: 'weekend', label: 'Weekend' },
  { id: 'ending', label: 'In scadenza' },
]

/**
 * A date chip together with the Rome day it was picked on. "Oggi" means the
 * day it was tapped: the URL keeps it with its day, and an app left open (an iPhone
 * PWA resumed the next morning) drops it once the page's clock reaches
 * another day, instead of showing yesterday's "Oggi" (EV2).
 */
export interface DatePick {
  chip: DateChip
  day: string
}

/** The chip still in effect at `now`, or null when none was picked or it was picked on another day. */
export function activeChip(pick: DatePick | null, now: number): DateChip | null {
  return pick !== null && pick.day === romeDate(now) ? pick.chip : null
}

/** The pick as the URL keeps it ("today.2026-12-31"), and back; null for anything else. */
export const chipToParam = (pick: DatePick): string => `${pick.chip}.${pick.day}`
export function chipFromParam(raw: string | null): DatePick | null {
  const [id, day] = (raw ?? '').split('.')
  const chip = DATE_CHIPS.find((c) => c.id === id)?.id
  return chip && day ? { chip, day } : null
}

/** "Settimana": today and the six days after it. */
export function weekRange(now: number): [string, string] {
  const today = romeDate(now)
  return [today, addDaysUtc(today, 6)]
}

/** Inclusive local-day range [from, to] of a chip. Weekend = Sat+Sun, or what is left of it. */
export function chipRange(chip: DateChip, now: number): [string, string] {
  const today = romeDate(now)
  if (chip === 'today') return [today, today]
  if (chip === 'tomorrow') {
    const t = addDaysUtc(today, 1)
    return [t, t]
  }
  if (chip === 'ending') return [today, addDaysUtc(today, ENDING_DAYS)]
  const dow = new Date(`${today}T12:00:00Z`).getUTCDay() // 0 = Sun
  if (dow === 0) return [today, today]
  if (dow === 6) return [today, addDaysUtc(today, 1)]
  return [addDaysUtc(today, 6 - dow), addDaysUtc(today, 7 - dow)]
}

/**
 * An event matches when it covers any day of the range. A sparse series
 * (weekly game night over months) would match everything, so it is judged
 * by its real dates, or by its listing day when the file does not give them.
 */
export function matchesRange(e: EventItem, [from, to]: [string, string], now: number): boolean {
  if (isSparseSeries(e) && !realDates(e)) {
    const d = listingDay(e, now)
    return d >= from && d <= to
  }
  return happensBetween(e, from, to)
}

/**
 * Days left (0 = last day is today) for a multi-day event that is already
 * running and ends within ENDING_DAYS; null otherwise. Single-day events and
 * sparse series (whose end is just the end of the run) are never "ending".
 */
export function endingInDays(e: EventItem, now: number): number | null {
  if (!e.end || isSparseSeries(e)) return null
  const [today, limit] = chipRange('ending', now)
  const first = localDay(e.start)
  const last = localDay(e.end)
  if (!(first < last && first <= today && last >= today && last <= limit)) return null
  return Math.round((Date.parse(`${last}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000)
}

/** Does the event belong under this chip? Day chips use the range; "ending" is its own rule. */
export function matchesChip(e: EventItem, chip: DateChip, now: number): boolean {
  if (chip !== 'ending') return matchesRange(e, chipRange(chip, now), now)
  return endingInDays(e, now) !== null
}

// --- Subcategories -----------------------------------------------------------------

/** Selected subcategory ids that belong to one of `cats` (a deselected category's picks do nothing). */
export function effectiveSubs(subs: readonly string[], cats: readonly string[]): string[] {
  return subs.filter((id) => {
    const c = categoryOfSubcategory(id)
    return c !== null && cats.includes(c)
  })
}

/**
 * Second-level filter, applied to the event's primary category only: when
 * subcategories of that category are selected, the event must carry one of
 * them (so one WITHOUT a subcategory is out). Other categories are untouched.
 */
export function matchesSubcategory(e: EventItem, subs: readonly string[]): boolean {
  if (subs.length === 0) return true
  const mine = subs.filter((id) => categoryOfSubcategory(id) === categoryOf(e))
  return mine.length === 0 || (e.subcategory !== undefined && mine.includes(e.subcategory))
}

/** Events hidden only because they lack a subcategory while `category` has an active subcategory filter. */
export function lacksSubcategory(e: EventItem, category: string): boolean {
  return categoryOf(e) === category && !subcategoryKnown(e)
}

function subcategoryKnown(e: EventItem): boolean {
  return e.subcategory !== undefined && categoryOfSubcategory(e.subcategory) === categoryOf(e)
}

// --- Remembered selection --------------------------------------------------------

const KEY = 'dashboard:events-filters'

export interface StoredFilters {
  /** null = "not touched": favourites are the default. */
  cats: string[] | null
  /** "Come" tags (format.ts); missing in older stored values = none. */
  formats: string[]
  showHidden: boolean
  /** Only towns within this many driving minutes of Rovereto (distance.ts); null = any. */
  maxMin: number | null
  /** Subcategory ids (subcategories.ts); null = not touched, DEFAULT_SUBS apply. */
  subs: string[] | null
}

export const EMPTY_FILTERS: StoredFilters = {
  cats: null,
  formats: [],
  showHidden: false,
  maxMin: null,
  subs: null,
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

function sanitizeFilters(v: unknown): StoredFilters {
  if (!v || typeof v !== 'object') return EMPTY_FILTERS
  const o = v as Record<string, unknown>
  // Both empty is what "Azzera" stored before RV17, when it ended the defaults for good: back to them.
  if (Array.isArray(o.cats) && Array.isArray(o.subs) && o.cats.length + o.subs.length === 0)
    return sanitizeFilters({ ...o, cats: null, subs: null })
  return {
    cats: Array.isArray(o.cats) ? strings(o.cats) : null,
    formats: cleanFormats(strings(o.formats)),
    showHidden: o.showHidden === true,
    subs: Array.isArray(o.subs) ? strings(o.subs).filter((id) => categoryOfSubcategory(id) !== null) : null,
    maxMin: typeof o.maxMin === 'number' && DISTANCE_STEPS.includes(o.maxMin as never) ? o.maxMin : null,
  }
}

/** Never throws: storage may be blocked, or the value malformed. */
export function loadFilters(): StoredFilters {
  return readJSON(KEY, sanitizeFilters, EMPTY_FILTERS)
}

export function saveFilters(f: StoredFilters): void {
  writeJSON(KEY, f)
}
