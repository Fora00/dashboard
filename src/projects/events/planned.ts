import type { MarkedEvent } from './markState'
import type { PlannedEvent } from './types'
import { isManual } from './custom'
import { daysBetweenUtc, romeDayKey } from '../../lib/dates'
import { happensBetween, hasTime, isSparseSeries, localDay, realDates } from './model'

// What the owner plans to do, for the other projects: the ONE reader of saved
// and "Ci vado" events outside the Events page (Life's week export and Oggi).
// It works on resolved marks (markState.ts), so a moved event is on its new
// day and a cancelled one says so. Pure, no React, no Dexie.

export const MAX_SAVED_EVENTS = 30
/** A longer run (an exhibition) has no day of its own: it never shows up in one day's plan. */
export const MAX_DAY_SPAN = 7

const SHOWS = ['cinema', 'theatre', 'concerts']

/** The real dates a mark is about. "Ci vado" on a show with many dates is the one on screen when it was tapped (the owner's own weekly event: every date). */
function datesOf({ mark, event }: MarkedEvent): string[] | null {
  const live = realDates(event)
  const oneNight = mark.state === 'going' && event.occurrences > 1 && SHOWS.includes(event.category) && !isManual(event)
  if (!oneNight) return live
  const tapped = romeDayKey(mark.updatedAt)
  const then = realDates(mark.event)?.find((d) => localDay(d) >= tapped) ?? mark.event.start
  return [live?.find((d) => localDay(d) === localDay(then)) ?? then]
}

function planned(m: MarkedEvent, from: string, to: string): PlannedEvent | null {
  const { mark, event } = m
  if (mark.state === 'hidden') return null
  const dates = datesOf(m)
  const inPeriod = (d: string) => localDay(d) >= from && localDay(d) <= to
  const at = dates ? dates.find(inPeriod) : happensBetween(event, from, to) ? event.start : undefined
  if (at === undefined) return null
  return {
    event,
    state: mark.state,
    at,
    timed: dates ? hasTime(at) : !event.allDay,
    notice: event.cancelled ? 'cancelled' : event.unlisted ? 'unlisted' : null,
  }
}

const byTime = (a: PlannedEvent, b: PlannedEvent) =>
  Date.parse(a.at) - Date.parse(b.at) || a.event.title.localeCompare(b.event.title)

/** One line per live event, even when two marks lead to it ("Ci vado" wins). */
function unique(list: PlannedEvent[]): PlannedEvent[] {
  const out = new Map<string, PlannedEvent>()
  for (const p of list) if (out.get(p.event.id)?.state !== 'going') out.set(p.event.id, p)
  return [...out.values()].sort(byTime)
}

/** Saved and "Ci vado" events that happen in [from, to], by time. At most MAX_SAVED_EVENTS, "Ci vado" never cut. */
export function plannedBetween(marked: readonly MarkedEvent[], from: string, to: string): PlannedEvent[] {
  const all = unique(marked.map((m) => planned(m, from, to)).filter((p) => p !== null))
  let room = MAX_SAVED_EVENTS - all.filter((p) => p.state === 'going').length
  return all.filter((p) => p.state === 'going' || room-- > 0)
}

/** The "Ci vado" (or only saved) events of one day. Long runs and series whose dates are not known are left out: no guessing. */
export function goingOn(
  marked: readonly MarkedEvent[],
  day: string,
  wanted: PlannedEvent['state'] = 'going',
): PlannedEvent[] {
  return plannedBetween(marked, day, day).filter(({ state, event }) => {
    if (state !== wanted) return false
    if (event.occurrences > 1) return realDates(event) !== null || !isSparseSeries(event)
    return daysBetweenUtc(localDay(event.start), localDay(event.end ?? event.start)) < MAX_DAY_SPAN
  })
}
