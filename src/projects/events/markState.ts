import type { EventInterest, EventMark } from '../../lib/db'
import type { EventItem, EventSource, EventsFile } from './types'
import { addDaysUtc, romeDayKey } from '../../lib/dates'
import { isManual } from './custom'
import { normalizeText } from './filters'
import { isPastEvent } from './marks'
import { happensBetween, isOver, localDay } from './model'

// What the owner's marks stand for TODAY. A mark is keyed by the event's id
// and carries a snapshot taken at tap time, but ids change (a series folds or
// unfolds, two sources merge, a date moves) and events are called off. This is
// the one place that puts a mark next to events.json: the page, the pruning
// and Life (planned.ts) all read the result. Pure, no React, no Dexie.

export interface MarkedEvent {
  mark: EventMark
  /** The live event, or the mark's snapshot when there is none (`unlisted` set when that is worth a warning). */
  event: EventItem
  /** Ids of the live events the mark stands for: its own, or the ones it was matched to. Empty = snapshot only. */
  covers: string[]
}

/** The part of events.json that says how far it can be trusted. */
export type FileState = Pick<EventsFile, 'generatedAt' | 'sources'>

/** A source with at least this many events that now gives 0 is suspicious (scripts/events/health.ts ZERO_ALERT_MIN). */
const ZERO_ALERT_MIN = 5

/** Can the absence of an event be believed? Not when its source failed, or lost most of its events at once. */
function isSettled(s: EventSource): boolean {
  return s.ok && !s.drop && !(s.count === 0 && (s.lastNonZero ?? 0) >= ZERO_ALERT_MIN)
}

const titleKey = (e: Pick<EventItem, 'title' | 'city'>) => `${normalizeText(e.title)}|${normalizeText(e.city)}`
const lastDayOf = (e: EventItem) => localDay(e.end ?? e.start)
const isSeries = (e: EventItem) => e.occurrences > 1

/**
 * The live event(s) of a mark whose id is gone, by title and city, among
 * `same` (not over, start order). Nothing when it cannot be told:
 * - a mark on a folded series stands for the activity: hidden covers every
 *   date left unmarked, saved / going the next one (as the folded card did);
 * - a mark on one date matches the one record of that day (that hour, when
 *   there are more), or, when no record is on that day, the only record there
 *   is, provided it was published after the mark: one that was already there
 *   is another date, not this one moved.
 */
function matchByTitle(mark: EventMark, same: readonly EventItem[], markIds: ReadonlySet<string>): EventItem[] {
  const snap = mark.event
  if (same.length === 0 || new Set(same.map((e) => e.category)).size > 1) return []
  const free = (list: readonly EventItem[]) => list.filter((e) => !markIds.has(e.id))
  if (isSeries(snap)) return mark.state === 'hidden' ? free(same) : free(same.slice(0, 1))
  const single = same.filter((e) => !isSeries(e))
  const sameHour = single.filter((e) => !e.allDay && Date.parse(e.start) === Date.parse(snap.start))
  if (sameHour.length === 1) return free(sameHour)
  const day = localDay(snap.start)
  const sameDay = single.filter((e) => localDay(e.start) === day)
  if (sameDay.length > 0) return sameDay.length === 1 ? free(sameDay) : []
  const [only] = same
  if (!only || same.length > 1 || isSeries(only)) return []
  return only.firstSeen && Date.parse(only.firstSeen) > mark.updatedAt ? free([only]) : []
}

/** Live events by title and city, not over, by start: only built when a mark has lost its id. */
function byTitle(events: readonly EventItem[], now: number): Map<string, EventItem[]> {
  const out = new Map<string, EventItem[]>()
  for (const e of events) {
    if (isManual(e) || isOver(e, now)) continue
    const key = titleKey(e)
    const list = out.get(key)
    if (list) list.push(e)
    else out.set(key, [e])
  }
  for (const list of out.values()) list.sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  return out
}

/**
 * Is a saved / going event that is still ahead really gone from the file?
 * Only a file made after the mark, whose sources for that event all work, can
 * say so, and only when no record of the same title and city is on that day.
 */
function isUnlisted(mark: EventMark, same: readonly EventItem[], file: FileState | null, now: number): boolean {
  const e = mark.event
  if (mark.state === 'hidden' || !file || isManual(e) || isOver(e, now)) return false
  if (!(Date.parse(file.generatedAt) > mark.updatedAt)) return false
  if (isSeries(e) ? same.length > 0 : same.some((o) => happensBetween(o, localDay(e.start), lastDayOf(e)))) return false
  const own = file.sources.filter((s) => e.sources.includes(s.id))
  return own.length > 0 && own.every(isSettled)
}

/**
 * Is an event saved? ★ writes a mark and a +1 signal, but a row from before
 * RV17, or from a device still on the old version, may be only one of them:
 * either is enough. A hidden event is not; "Ci vado" keeps the ★ it had.
 */
export function isSaved(mark: Pick<EventMark, 'state'> | undefined, liked: boolean): boolean {
  return mark?.state === 'saved' || (liked && mark?.state !== 'hidden')
}

/** The same for an event on a page, whose rows may still carry an id it had before. */
export function savedOnPage(
  id: string,
  marks: ReadonlyMap<string, EventMark>,
  interest: ReadonlyMap<string, EventInterest['value']>,
): boolean {
  const mark = marks.get(id)
  return isSaved(mark, interest.get(id) === 1 || (mark !== undefined && interest.get(mark.id) === 1))
}

/**
 * Every mark next to the live events: `events` is the whole events.json plus
 * the hand-added ones (never the page's filtered list, or a filtered event
 * would look gone), `file` null when there is no file at all. With `signals`,
 * an event still ahead that has a like and no mark comes as saved too
 * (isSaved); such a mark is made up here and exists in no table.
 */
export function resolveMarks(
  marks: readonly EventMark[],
  events: readonly EventItem[],
  file: FileState | null,
  now: number,
  signals: readonly Pick<EventInterest, 'id' | 'value' | 'updatedAt'>[] = [],
): MarkedEvent[] {
  const byId = new Map(events.map((e) => [e.id, e]))
  const markIds = new Set(marks.map((m) => m.id))
  const lost = marks.some((m) => !byId.has(m.id))
  const titles = lost ? byTitle(events, now) : new Map<string, EventItem[]>()
  const sameAs = (m: EventMark) => titles.get(titleKey(m.event)) ?? []

  const matches = new Map<string, EventItem[]>()
  /** live event id -> the states of the marks that claim it. */
  const claims = new Map<string, Set<EventMark['state']>>()
  for (const m of marks) {
    if (byId.has(m.id) || isManual(m.event)) continue
    // One date that is over: whatever has its title now is another date.
    if (!isSeries(m.event) && isPastEvent(m.event, now)) continue
    const found = matchByTitle(m, sameAs(m), markIds)
    matches.set(m.id, found)
    for (const e of found) claims.set(e.id, (claims.get(e.id) ?? new Set()).add(m.state))
  }

  const marked = marks.map((mark): MarkedEvent => {
    const live = byId.get(mark.id)
    if (live) return { mark, event: live, covers: [live.id] }
    // Two marks that disagree on one event: neither gets it.
    const found = (matches.get(mark.id) ?? []).filter((e) => claims.get(e.id)?.size === 1)
    const [first] = found
    if (first) return { mark, event: first, covers: found.map((e) => e.id) }
    const unlisted = !mark.event.cancelled && isUnlisted(mark, sameAs(mark), file, now)
    return { mark, event: unlisted ? { ...mark.event, unlisted: true } : mark.event, covers: [] }
  })
  const taken = new Set(marked.flatMap((m) => [m.mark.id, ...m.covers]))
  for (const s of signals) {
    const event = s.value === 1 && !taken.has(s.id) ? byId.get(s.id) : undefined
    if (!event || isOver(event, now)) continue
    marked.push({
      mark: { id: s.id, state: 'saved', event, updatedAt: s.updatedAt },
      event,
      covers: [s.id],
    })
  }
  return marked
}

/** live event id -> its mark. */
export function markByEvent(marked: readonly MarkedEvent[]): Map<string, EventMark> {
  const out = new Map<string, EventMark>()
  for (const m of marked) for (const id of m.covers.length ? m.covers : [m.mark.id]) out.set(id, m.mark)
  return out
}

/** Saved / going events still ahead that were called off or left the list. */
export function calledOff(marked: readonly MarkedEvent[], now: number): MarkedEvent[] {
  return marked.filter(
    (m) => m.mark.state !== 'hidden' && (m.event.cancelled || m.event.unlisted) && !isPastEvent(m.event, now),
  )
}

/** Single events that live on under one new id: their marks can move there for good (eventInterestSync.ts). */
export function movedMarks(marked: readonly MarkedEvent[]): MarkedEvent[] {
  return marked.filter((m) => !isSeries(m.mark.event) && m.covers.length === 1 && m.covers[0] !== m.mark.id)
}

/** Days a mark on a hand-added event outlives it (the event's own row goes after two weeks). */
const MANUAL_KEEP_DAYS = 14

/**
 * The saved / hidden marks to delete: the event is over ON ITS LIVE DATES.
 * When it is not in the file, only a file made after its last day, by sources
 * that work, can confirm that it is over and was not moved: a missing, old,
 * broken or shrunken file never deletes a mark. `going` is the history: kept.
 */
export function marksToPrune(
  marked: readonly MarkedEvent[],
  events: readonly EventItem[],
  file: FileState | null,
  now: number,
): EventMark[] {
  const out: EventMark[] = []
  let titles: Map<string, EventItem[]> | null = null
  for (const { mark, event, covers } of marked) {
    if (mark.state === 'going' || !isPastEvent(event, now)) continue
    if (covers.length === 0) {
      const last = lastDayOf(event)
      if (isManual(event)) {
        if (addDaysUtc(last, MANUAL_KEEP_DAYS) >= romeDayKey(now)) continue
      } else {
        const made = file ? Date.parse(file.generatedAt) : NaN
        if (!file || Number.isNaN(made) || romeDayKey(made) <= last) continue
        if (file.sources.some((s) => event.sources.includes(s.id) && !isSettled(s))) continue
        // Perhaps moved, seen too late to tell: published after the mark, before the old date.
        titles ??= byTitle(events, now)
        const same = titles.get(titleKey(event)) ?? []
        const seen = same.length === 1 ? Date.parse(same[0]?.firstSeen ?? '') : NaN
        if (seen > mark.updatedAt && romeDayKey(seen) <= last) continue
      }
    }
    out.push(mark)
  }
  return out
}
