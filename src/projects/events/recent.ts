import type { EventsCacheRow } from '../../lib/db'
import type { EventItem, EventsFile } from './types'
import { addDaysUtc, romeDayKey } from '../../lib/dates'
import { isOver, localDay } from './model'

/** "Già stato" offers what ended in the last RECENT_DAYS days, to be marked with "Ci vado". */
const RECENT_DAYS = 14

/** Over, and its last day is one of the last RECENT_DAYS. */
export function endedRecently(e: EventItem, now: number): boolean {
  return isOver(e, now) && localDay(e.end ?? e.start) >= addDaysUtc(romeDayKey(now), -RECENT_DAYS)
}

/**
 * What the new file no longer has because it is over: events.json keeps ended
 * events for one day only, so the device carries the recent ones along from the
 * copy it had. Pure; the result is stored beside the file, never inside it: for
 * the marks an event missing from the file has to look missing (markState.ts).
 */
export function carryPast(
  old: Pick<EventsCacheRow, 'file' | 'past'> | undefined,
  file: EventsFile,
  now: number,
): EventItem[] {
  if (!old) return []
  const same = (e: EventItem) => `${e.title}|${e.start}`
  const listed = new Set(file.events.flatMap((e) => [e.id, same(e)]))
  const out = new Map<string, EventItem>()
  for (const e of [...(old.past ?? []), ...old.file.events]) {
    if (!e.cancelled && !listed.has(e.id) && !listed.has(same(e)) && endedRecently(e, now)) out.set(e.id, e)
  }
  return [...out.values()]
}
