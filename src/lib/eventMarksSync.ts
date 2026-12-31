import { db, type EventMark, type EventPrefs } from './db'
import { createCloudSync, type TableSync } from './cloudSync'
import { sanitizeFavourites, sanitizeSnapshot } from '../projects/events/marks'
import { loadMarked } from '../projects/events/loadMarked'
import { marksToPrune } from '../projects/events/markState'
import type { EventItem } from '../projects/events/types'

// Local-first sync for the owner's saved/hidden events (db.eventMarks) and
// favourite categories (db.eventPrefs) on /events, on the generic engine in
// cloudSync.ts. Copied from src/lib/customEventsSync.ts.
//
// OWNER ONLY, like custom_events and life: both tables are gated by is_owner()
// (supabase/migrations/20261001130000_event_marks.sql), while the /events page
// itself is public. On anyone else's device every push is rejected (42501) and
// dead-lettered by the engine, which keeps the local row: saving and hiding
// still work there, they just never leave the device. Signed out, writes queue
// in the outbox and nothing is sent.
//
// Semantics:
//   * Un-saving / un-hiding DELETES the mark (an outbox tombstone), so it
//     propagates; pull and realtime remove it on the other devices.
//   * Last-writer-wins by updatedAt, client-side (realtime) and server-side
//     (ignore_stale_update trigger). Every write stamps
//     max(now, previous + 1) so a device with a slow clock still moves forward.
//   * Marks that existed before sync are queued once by the Dexie v15 upgrade
//     (db.ts), so the first sync is a union, never a wipe.
//   * The snapshot is rebuilt and capped by sanitizeSnapshot (marks.ts) on
//     every write AND in toRow, so a legacy oversized snapshot can't be
//     rejected forever by the server's size check.

export interface EventMarkRow {
  id: string
  state: 'saved' | 'going' | 'hidden'
  event: EventItem
  updated_at: number
}

export interface EventPrefsRow {
  id: 'prefs'
  favourite_categories: string[]
  updated_at: number
}

export const eventMarksTable: TableSync<EventMark, EventMarkRow> = {
  remote: 'event_marks',
  table: () => db.eventMarks,
  columns: 'id, state, event, updated_at',
  realtime: true,
  updatedAt: (m) => m.updatedAt,
  toRow: (m) => {
    const event = sanitizeSnapshot(m.event)
    // Throwing counts as a retryable local error and dead-letters after the
    // engine's cap; the local mark is kept either way.
    if (!event || event.id !== m.id) throw new Error('event_marks: bad snapshot')
    return { id: m.id, state: m.state, event, updated_at: m.updatedAt }
  },
  fromRow: (r) => {
    // A realtime UPDATE may arrive without the (TOASTed) jsonb snapshot, e.g.
    // the no-op update the LWW trigger emits. Never let that wipe the local
    // snapshot: throwing makes the engine skip the event; the next pull
    // reconciles.
    if (r.state !== 'saved' && r.state !== 'going' && r.state !== 'hidden') throw new Error('event_marks: bad state')
    const event = sanitizeSnapshot(r.event)
    if (!event || event.id !== r.id) throw new Error('event_marks: snapshot missing')
    return { id: r.id, state: r.state, event, updatedAt: Number(r.updated_at) }
  },
}

export const eventPrefsTable: TableSync<EventPrefs, EventPrefsRow> = {
  remote: 'event_prefs',
  // db.eventPrefs is keyed by the literal 'prefs'; the engine wants a string
  // key, so take the same table untyped.
  table: () => db.table<EventPrefs, string>('eventPrefs'),
  columns: 'id, favourite_categories, updated_at',
  realtime: true,
  updatedAt: (p) => p.updatedAt ?? 0,
  toRow: (p) => ({
    id: 'prefs',
    favourite_categories: sanitizeFavourites(p.favouriteCategories),
    updated_at: p.updatedAt ?? 0,
  }),
  fromRow: (r) => {
    if (r.id !== 'prefs' || !Array.isArray(r.favourite_categories)) throw new Error('event_prefs: bad row')
    return {
      id: 'prefs',
      favouriteCategories: sanitizeFavourites(r.favourite_categories),
      updatedAt: Number(r.updated_at),
    }
  },
}

const engine = createCloudSync({
  projectId: 'events',
  tables: [eventMarksTable, eventPrefsTable],
})

// --- Local mutations (used by the UI; safe with or without sync) -----------

/** A write stamp that is newer than now AND than the row it replaces. */
function stamp(prev?: number): number {
  return Math.max(Date.now(), (prev ?? 0) + 1)
}

/**
 * Mark events with one shared stamp. Used by the taps on an event
 * (eventInterestSync.ts), which own the rules and choose the stamp: it must be
 * newer than the marks it replaces. Events that can't be snapshotted are left out.
 */
export async function putEventMarks(
  events: readonly EventItem[],
  state: EventMark['state'],
  updatedAt: number,
): Promise<void> {
  const rows = events.flatMap((e) => {
    const event = sanitizeSnapshot(e)
    return event ? [{ id: event.id, state, event, updatedAt }] : []
  })
  await engine.upsertMany('event_marks', rows)
}

/** Put marks back exactly as given (Undo: the caller gives them a fresh stamp). */
export async function restoreEventMarks(marks: EventMark[]): Promise<void> {
  await engine.upsertMany('event_marks', marks)
}

/**
 * Keep a mark under the event's new id, with its state and stamp (the row at
 * the new id is new, so the server's LWW accepts it).
 */
export async function moveEventMark(mark: EventMark, to: EventItem): Promise<void> {
  const event = sanitizeSnapshot(to)
  if (!event || (await db.eventMarks.get(event.id))) return
  await engine.upsert('event_marks', { ...mark, id: event.id, event })
  await engine.remove('event_marks', mark.id)
}

/** Clear the marks of these ids (nothing is queued for the ones that have none). */
export async function removeEventMarks(ids: readonly string[]): Promise<void> {
  const rows = await db.eventMarks.bulkGet([...ids])
  await engine.removeMany(
    'event_marks',
    rows.flatMap((r) => (r ? [r.id] : [])),
  )
}

/**
 * Delete the marks (saved and hidden, never going) of events that are over on
 * their live dates; the rule, and why a bad file never deletes a mark, is
 * marksToPrune (events/markState.ts). Goes through the engine, so the deletion syncs and frees the server row; works signed
 * out too. Every device runs it, deleting an already-deleted row is harmless.
 */
export async function pruneEventMarks(now = Date.now()): Promise<number> {
  const { marked, events, file } = await loadMarked(now)
  const old = marksToPrune(marked, events, file, now)
  for (const m of old) await engine.remove('event_marks', m.id)
  return old.length
}

/** Replace the favourite categories (sanitised, de-duplicated). */
export async function setFavouriteCategories(ids: string[]): Promise<void> {
  const prev = await db.eventPrefs.get('prefs')
  await engine.upsert('event_prefs', {
    id: 'prefs',
    favouriteCategories: sanitizeFavourites(ids),
    updatedAt: stamp(prev?.updatedAt),
  })
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine

/** Bound React hook: this engine's live SyncStatus. */
