import { db } from '../../lib/db'
import { customToEventItem } from './custom'
import { resolveMarks, type FileState, type MarkedEvent } from './markState'
import type { EventItem } from './types'

/** The stored marks next to the stored events (offline copy of events.json + hand-added ones). Dexie only. */
export async function loadMarked(
  now: number,
): Promise<{ marked: MarkedEvent[]; events: EventItem[]; file: FileState | null }> {
  const marks = await db.eventMarks.toArray()
  // The file is big: not read when there is nothing to look up.
  if (marks.length === 0) return { marked: [], events: [], file: null }
  const [cache, custom] = await Promise.all([db.eventsCache.get('latest'), db.customEvents.toArray()])
  const file = cache?.file ?? null
  const events = [...(file?.events ?? []), ...custom.map(customToEventItem)]
  return { marked: resolveMarks(marks, events, file, now), events, file }
}
