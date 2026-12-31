import type { EventItem } from '../types'
import { addDaysUtc, romeDayKey, weekStartUtc } from '../../../lib/dates'
import { categoryOf, inCategory, ringRank } from './taxonomy.ts'
import { dayLabel, isOver, listingDay, nextRealDate, shortDay } from './dates.ts'

// The list's shape: events grouped by day, days by week, the series view and
// the Saved view. Pure, no React.

export interface DayGroup {
  key: string // local day, or a flat group (isFlatGroup)
  label: string
  events: EventItem[]
}

/**
 * Order inside one day: ring proximity (home, near, spot, no ring), then the
 * favourite categories before the rest, then start time, then title. Pure;
 * `favourites` = the owner's favourite categories (or the defaults).
 */
export function compareInDay(favourites: readonly string[]): (a: EventItem, b: EventItem) => number {
  const fav = (e: EventItem) => (favourites.some((c) => inCategory(e, c)) ? 0 : 1)
  return (a, b) =>
    ringRank(a) - ringRank(b) ||
    fav(a) - fav(b) ||
    Date.parse(a.start) - Date.parse(b.start) ||
    a.title.localeCompare(b.title)
}

/** Day-group keys that are one flat bucket (no week, no day heading, never folded). */
export function isFlatGroup(key: string): boolean {
  return FLAT_GROUPS.has(key)
}
const FLAT_GROUPS = new Set(['open-now', 'past', 'recent', 'series', 'just-saved'])

/**
 * Categories that repeat but are not a way to meet people: guided visits,
 * tastings, markets, exhibitions and performances. Left out of the series view
 * (owner, 2026-10-14); they stay in the main list.
 */
const NOT_A_GATHERING = new Set(['tours', 'food', 'festivals', 'exhibitions', 'theatre', 'concerts', 'cinema'])

/**
 * "Cose che si ripetono": one card per series (the crawler's `series.id`),
 * the next date that is not over, ordered by that date. `repeats` maps the
 * card's id to all its upcoming dates (next first), like groups.ts, for the
 * expandable rows. Finished series are left out.
 */
export function seriesGroups(
  events: EventItem[],
  now: number,
): { days: DayGroup[]; repeats: Map<string, EventItem[]> } {
  const bySeries = new Map<string, EventItem[]>()
  for (const e of events) {
    if (!e.series || NOT_A_GATHERING.has(categoryOf(e)) || isOver(e, now)) continue
    const list = bySeries.get(e.series.id)
    if (list) list.push(e)
    else bySeries.set(e.series.id, [e])
  }
  const repeats = new Map<string, EventItem[]>()
  const leads: EventItem[] = []
  for (const list of bySeries.values()) {
    list.sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.id.localeCompare(b.id))
    const [lead] = list
    if (!lead) continue
    leads.push(lead)
    if (list.length > 1) repeats.set(lead.id, list)
  }
  const next = (e: EventItem) => Date.parse(nextRealDate(e, now) ?? e.start)
  leads.sort((a, b) => next(a) - next(b) || a.title.localeCompare(b.title))
  return {
    days: leads.length ? [{ key: 'series', label: 'Cose che si ripetono', events: leads }] : [],
    repeats,
  }
}

/**
 * Groups by listing day (start, or next date for series). Within a day the
 * input order is kept, or sorted by `within` when given.
 */
export function groupByDay(
  events: EventItem[],
  now: number,
  within?: (a: EventItem, b: EventItem) => number,
): DayGroup[] {
  const keyed = events.map((e, i) => ({ e, i, day: listingDay(e, now) }))
  keyed.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : (within ? within(a.e, b.e) : 0) || a.i - b.i))
  const groups: DayGroup[] = []
  for (const { e, day } of keyed) {
    const last = groups[groups.length - 1]
    if (last && last.key === day) last.events.push(e)
    else groups.push({ key: day, label: dayLabel(day, now), events: [e] })
  }
  return groups
}

/**
 * The Saved view: `events` sorted by start, day groups by date ascending, and
 * the finished ones last in one 'past' group, the most recent first.
 */
export function savedGroups(events: EventItem[], now: number): DayGroup[] {
  const out = groupByDay(
    events.filter((e) => !isOver(e, now)),
    now,
  )
  const past = events.filter((e) => isOver(e, now)).reverse()
  if (past.length) out.push({ key: 'past', label: 'Passati', events: past })
  return out
}

export interface WeekGroup {
  key: string // Monday of the week (local day), or 'open-now'
  label: string
  days: DayGroup[]
  count: number
}

/** ISO 8601 week number of the week starting on `monday`. */
export function isoWeekNumber(monday: string): number {
  const thursday = new Date(`${addDaysUtc(monday, 3)}T12:00:00Z`)
  const jan1 = Date.UTC(thursday.getUTCFullYear(), 0, 1, 12)
  return Math.floor((thursday.getTime() - jan1) / 86_400_000 / 7) + 1
}

/** "Questa settimana", "Prossima settimana", else "Settimana 43 · 19 ott – 25 ott". */
export function weekLabel(start: string, now: number): string {
  const thisWeek = weekStartUtc(romeDayKey(now))
  if (start === thisWeek) return 'Questa settimana'
  if (start === addDaysUtc(thisWeek, 7)) return 'Prossima settimana'
  const noWeekday = (day: string) => shortDay(day).split(' ').slice(1).join(' ')
  return `Settimana ${isoWeekNumber(start)} · ${noWeekday(start)} – ${noWeekday(addDaysUtc(start, 6))}`
}

/** The week bucket of a day group: its Monday, or its own key for a flat group. */
const weekOf = (g: DayGroup) => (isFlatGroup(g.key) ? g.key : weekStartUtc(g.key))

/**
 * Buckets consecutive day groups into weeks (Mon–Sun); the 'open-now' and
 * 'past' groups stay their own buckets. `days` may be cut to the first page;
 * each `count` is over `whole`, all the groups, so a week cut in two still
 * says how many events it has.
 */
export function groupByWeek(days: DayGroup[], now: number, whole: DayGroup[] = days): WeekGroup[] {
  const counts = new Map<string, number>()
  for (const g of whole) counts.set(weekOf(g), (counts.get(weekOf(g)) ?? 0) + g.events.length)
  const out: WeekGroup[] = []
  for (const g of days) {
    const flat = isFlatGroup(g.key)
    const key = weekOf(g)
    const last = out[out.length - 1]
    if (last && last.key === key && !flat) {
      last.days.push(g)
    } else {
      out.push({ key, label: flat ? g.label : weekLabel(key, now), days: [g], count: counts.get(key) ?? 0 })
    }
  }
  return out
}
