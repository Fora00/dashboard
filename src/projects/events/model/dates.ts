import type { EventItem } from '../types'
import { addDaysUtc, daysBetweenUtc, romeDayKey, weekStartUtc } from '../../../lib/dates'

// Dates and times of one event, as the page shows them. events.json carries
// Europe/Rome offsets; the first 10 chars of start/end are the local (Rome)
// date.

export const TZ = 'Europe/Rome'
const LOCALE = 'it-IT'

// Rome / UTC-noon day helpers live in src/lib/dates.ts (one copy).
export { romeDayKey as romeDate, weekStartUtc as weekStart }

/** Local date `YYYY-MM-DD` of an event ISO string (its own offset is Rome's). */
export function localDay(iso: string): string {
  return iso.slice(0, 10)
}

/** The last local day the event covers (inclusive). */
function lastDay(e: EventItem): string {
  return localDay(e.end ?? e.start)
}

/**
 * Has the event fully finished at `now`? All-day: after its last day. Timed:
 * after `end`; without an end it stays until the end of its start day (a
 * source with no end time would otherwise vanish the minute it starts).
 */
export function isOver(e: EventItem, now: number): boolean {
  if (e.allDay || !e.end) return romeDayKey(now) > lastDay(e)
  return now >= Date.parse(e.end)
}

/** Recomputed with the device clock; the file's `ongoing` is ignored. */
export function isOngoingNow(e: EventItem, now: number): boolean {
  if (e.allDay) {
    const today = romeDayKey(now)
    // A folded record whose dates are known is on only on those days.
    if (realDates(e)) return happensBetween(e, today, today)
    return localDay(e.start) <= today && today <= lastDay(e)
  }
  const start = Date.parse(e.start)
  const end = e.end ? Date.parse(e.end) : start
  return start <= now && now < end
}

/**
 * Order of an event listed today: 0 still to start, 1 no time given, 2 already
 * started. What one can still go to comes first.
 */
export function startedRank(e: EventItem, now: number): 0 | 1 | 2 {
  const today = romeDayKey(now)
  const at = realDates(e)?.find((d) => localDay(d) === today) ?? e.start
  if (localDay(at) < today) return 2
  if (!hasTime(at)) return 1
  return Date.parse(at) > now ? 0 : 2
}

/** The real dates of a folded record (start instants, ascending); null when the file does not give them. */
export function realDates(e: EventItem): string[] | null {
  return Array.isArray(e.dates) && e.dates.length > 0 ? e.dates : null
}

/** Does the event happen on a day of [from, to]? On its real dates when they are known, else anywhere in its span. */
export function happensBetween(e: EventItem, from: string, to: string): boolean {
  const dates = realDates(e)
  if (dates) return dates.some((d) => localDay(d) >= from && localDay(d) <= to)
  return localDay(e.start) <= to && lastDay(e) >= from
}

/** The next real date (start instant) of a folded record, today included; null when unknown or finished. */
export function nextRealDate(e: EventItem, now: number): string | null {
  const today = romeDayKey(now)
  return realDates(e)?.find((d) => localDay(d) >= today) ?? null
}

/**
 * A folded, sparse series (weekly game night, monthly tasting): `occurrences`
 * dates spread over its span, fewer than one date every two days. A folded
 * record that is near-daily (a museum's opening days) is really a long
 * exhibition and is not a series here.
 */
export function isSparseSeries(e: EventItem): boolean {
  if (!(e.occurrences > 1)) return false
  const span = daysBetweenUtc(localDay(e.start), lastDay(e)) + 1
  return (realDates(e)?.length ?? e.occurrences) / span < 0.5
}

/**
 * Next date (local day key) of a sparse series: the real one when the record
 * has its `dates`. A file from before 2026-12-30 has only first/last date +
 * count, so there the cadence is estimated as span / (N-1) days from the first
 * date: exact for regular weekly/daily series, approximate otherwise.
 */
export function nextSeriesDay(e: EventItem, now: number): string {
  const real = nextRealDate(e, now)
  if (real) return localDay(real)
  const first = localDay(e.start)
  const last = lastDay(e)
  const today = romeDayKey(now)
  if (first >= today) return first
  const step = Math.max(1, Math.round(daysBetweenUtc(first, last) / Math.max(1, e.occurrences - 1)))
  const next = addDaysUtc(first, Math.ceil(daysBetweenUtc(first, today) / step) * step)
  return next > last ? last : next
}

/** Started before today and not over: goes in the "Open now" group. */
export function isLongRunning(e: EventItem, now: number): boolean {
  return localDay(e.start) < romeDayKey(now) && isOngoingNow(e, now) && !isSparseSeries(e)
}

function fmt(iso: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: TZ, ...opts }).format(new Date(iso))
}

const DATE_SHORT: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }

/** "gio 2 ott" -> "Gio 2 ott": only the weekday's first letter is capitalised. */
function capFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }

/** "gio 2 ott" / "gio 2 ott, 20:30–23:00" / "16 mag – 18 ott" (all-day end inclusive). */
export function formatRange(e: EventItem): string {
  const startDay = localDay(e.start)
  if (e.allDay) {
    const endDay = lastDay(e)
    if (endDay === startDay) return fmt(e.start, DATE_SHORT)
    const sameYear = startDay.slice(0, 4) === endDay.slice(0, 4)
    const o: Intl.DateTimeFormatOptions = sameYear
      ? { day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' }
    return `${fmt(e.start, o)} – ${fmt(e.end ?? e.start, o)}`
  }
  const head = `${fmt(e.start, DATE_SHORT)}, ${fmt(e.start, TIME)}`
  if (!e.end) return head
  if (localDay(e.end) === startDay) return `${head}–${fmt(e.end, TIME)}`
  return `${head} – ${fmt(e.end, DATE_SHORT)}, ${fmt(e.end, TIME)}`
}

/** The end of one date that lasts `minutes`. */
const dateEnd = (at: string, minutes: number) => new Date(Date.parse(at) + minutes * 60_000).toISOString()

/** Under the heading of `day`: only the time ("20:30–23:00", "tutto il giorno") when the event is all in that day. */
export function formatInDay(e: EventItem, day: string): string {
  const at = realDates(e)?.find((d) => localDay(d) === day)
  if (at && hasTime(at)) return e.minutes ? `${fmt(at, TIME)}–${fmt(dateEnd(at, e.minutes), TIME)}` : fmt(at, TIME)
  if (localDay(e.start) !== day || lastDay(e) !== day) return formatRange(e)
  if (e.allDay) return 'tutto il giorno'
  return e.end ? `${fmt(e.start, TIME)}–${fmt(e.end, TIME)}` : fmt(e.start, TIME)
}

/** "Oggi", "Domani", else "gio 2 ott" for a local day key. */
export function dayLabel(day: string, now: number): string {
  const today = romeDayKey(now)
  if (day === today) return 'Oggi'
  if (day === addDaysUtc(today, 1)) return 'Domani'
  return capFirst(fmt(`${day}T12:00:00Z`, DATE_SHORT))
}

/** The day an event is listed under: its start, or a series' next date. */
export function listingDay(e: EventItem, now: number): string {
  const folded = isSparseSeries(e) || realDates(e) !== null
  return folded && localDay(e.start) < romeDayKey(now) ? nextSeriesDay(e, now) : localDay(e.start)
}

/** Has a start instant a time of day? Local midnight means "that day, no time given". */
export function hasTime(iso: string): boolean {
  const t = iso.slice(11, 16)
  return t !== '' && t !== '00:00'
}

/** "prossima gio 3 dic, 20:30" from a real date; "prossima ≈ gio 3 dic" when a folded series' date is only estimated. */
export function nextDateLabel(e: EventItem, now: number): string {
  const at = e.occurrences > 1 ? nextRealDate(e, now) : e.start
  if (!at) return `prossima ≈ ${shortDay(listingDay(e, now))}`
  return `prossima ${shortDay(localDay(at))}${hasTime(at) && !(e.occurrences <= 1 && e.allDay) ? `, ${fmt(at, TIME)}` : ''}`
}

/** When it is, for a text that leaves the page: the range, and the next date of a folded series. */
export function whenText(e: EventItem, now: number): string {
  return isSparseSeries(e) ? `${formatRange(e)} · ${nextDateLabel(e, now)}` : formatRange(e)
}

/** "gio 2 ott" for a local day key (no Oggi/Domani), for the series hint. */
export function shortDay(day: string): string {
  return fmt(`${day}T12:00:00Z`, DATE_SHORT)
}

const WEEKDAYS = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']

/** "ogni giovedì", "ogni 2 settimane", "ogni mese"; null when the event is not part of a series. */
export function cadenceLabel(e: Pick<EventItem, 'series'>): string | null {
  const s = e.series
  if (!s) return null
  const day = s.weekday !== null ? WEEKDAYS[s.weekday] : undefined
  if (s.cadence === 'weekly') return day ? `ogni ${day}` : 'ogni settimana'
  if (s.cadence === 'biweekly') return day ? `ogni 2 settimane · ${day}` : 'ogni 2 settimane'
  if (s.cadence === 'monthly') return day ? `ogni mese · ${day}` : 'ogni mese'
  return null
}

const rtf = new Intl.RelativeTimeFormat('it', { numeric: 'auto' })

/** "3 hours ago" style age of an ISO timestamp. */
export function relativeTime(iso: string, now: number): string {
  const diff = Date.parse(iso) - now
  const mins = Math.round(diff / 60000)
  if (Math.abs(mins) < 60) return rtf.format(mins, 'minute')
  const hours = Math.round(mins / 60)
  if (Math.abs(hours) < 48) return rtf.format(hours, 'hour')
  return rtf.format(Math.round(hours / 24), 'day')
}

/**
 * First published after `since` (epoch ms of the previous visit, visit.ts).
 * No baseline (first visit) or no `firstSeen` (older file, hand-added event)
 * = never new.
 */
export function isNew(e: Pick<EventItem, 'firstSeen'>, since: number | null): boolean {
  if (since === null || !e.firstSeen) return false
  const t = Date.parse(e.firstSeen)
  return !Number.isNaN(t) && t > since
}
