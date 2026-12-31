import { db } from '../../lib/db'
import { customToEventItem } from './custom'
import { resolveMarks, type FileState, type MarkedEvent } from './markState'
import type { EventItem } from './types'

/**
 * The stored marks next to the stored events (offline copy of events.json + hand-added ones). Dexie only.
 * `likes`: also the events saved only through their signal (markState.ts), for whoever shows them; the
 * clean-up of the marks works on the stored ones alone.
 */
export async function loadMarked(
  now: number,
  { likes = false }: { likes?: boolean } = {},
): Promise<{ marked: MarkedEvent[]; events: EventItem[]; file: FileState | null }> {
  const [marks, signals] = await Promise.all([
    db.eventMarks.toArray(),
    likes ? db.eventInterest.where('value').equals(1).toArray() : [],
  ])
  // The file is big: not read when there is nothing to look up.
  if (marks.length + signals.length === 0) return { marked: [], events: [], file: null }
  const [cache, custom] = await Promise.all([db.eventsCache.get('latest'), db.customEvents.toArray()])
  const file = cache?.file ?? null
  const events = [...(file?.events ?? []), ...custom.map(customToEventItem)]
  return { marked: resolveMarks(marks, events, file, now, signals), events, file }
}
