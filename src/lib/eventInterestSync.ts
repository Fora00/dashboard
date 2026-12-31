import { db, type EventInterest, type EventMark } from './db'
import { createCloudSync, type TableSync } from './cloudSync'
import { moveEventMark, putEventMarks, removeEventMarks, restoreEventMarks } from './eventMarksSync'
import { isValidMarkId } from '../projects/events/marks'
import { loadMarked } from '../projects/events/loadMarked'
import { isManual } from '../projects/events/custom'
import { repeatKey } from '../projects/events/groups'
import { isSaved, movedMarks } from '../projects/events/markState'
import { asInterestValue, interestFeatures, sanitizeFeatures, type InterestFeatures } from '../projects/events/interest'
import type { EventItem, InterestValue } from '../projects/events/types'

// Local-first sync for the owner's likes and 👎 on /events (db.eventInterest),
// on the generic engine in cloudSync.ts, and the taps on an event (★, "Ci
// vado", 👎, Nascondi), which write this table and event_marks together.
//
// OWNER ONLY, like event_marks: gated by is_owner()
// (supabase/migrations/20261009150000_event_interest.sql), while the /events
// page itself is public. On anyone else's device every push is rejected
// (42501) and dead-lettered by the engine, which keeps the local row: the
// buttons still work there, the signals just never leave the device. Signed
// out, writes queue in the outbox and nothing is sent.
//
// Semantics:
//   * Tapping the pressed button again DELETES the signal (an outbox
//     tombstone), so it propagates. Rows are never pruned with the events: the
//     `features` snapshot is what keeps them useful after events.json drops
//     the event.
//   * Last-writer-wins by updatedAt, client-side (realtime) and server-side
//     (ignore_stale_update trigger). Every write stamps
//     max(now, previous + 1) so a device with a slow clock still moves forward.
//
// ★ is ONE button since RV17 (it was 👍 and ★): it saves the event (a `saved`
// mark, so it is in Salvati) and teaches (a +1 signal, which outlives it).
// Rows from before, or from a device still on the old version, may have only
// one of the two. An event is saved when EITHER says so (isSaved, markState.ts)
// and nothing is rewritten to make them agree; taking the ★ off removes both.
//   * "Ci vado" wins over saved in the mark and the +1 stays beside it, so
//     taking "Ci vado" off brings the event back to saved.
//   * Hand-added events get the mark only: adding one is already a pick.
//
// 👎 teaches and hides, Nascondi only hides (it teaches nothing). Both take
// every date of a repeating activity (the caller passes them), with ONE signal
// on the tapped one: many would distort the learned scores. Saved and "Ci
// vado" dates are left alone. The rule that tells which hides a tap made, with
// no extra column: rows written by one tap share ONE updatedAt. So leaving a
// 👎 (tapping it again, or ★) un-hides exactly the hidden marks that carry the
// signal's stamp, and an earlier or later Nascondi, which has another one,
// stays. Stamps sync, so the rule holds on every device.

export interface EventInterestRow {
  id: string
  value: number
  features: InterestFeatures
  updated_at: number
}

export const eventInterestTable: TableSync<EventInterest, EventInterestRow> = {
  remote: 'event_interest',
  table: () => db.eventInterest,
  columns: 'id, value, features, updated_at',
  realtime: true,
  updatedAt: (r) => r.updatedAt,
  toRow: (r) => {
    const features = sanitizeFeatures(r.features)
    const value = asInterestValue(r.value)
    // Throwing counts as a retryable local error and dead-letters after the
    // engine's cap; the local row is kept either way.
    if (!features || value === null || !isValidMarkId(r.id)) throw new Error('event_interest: bad row')
    return { id: r.id, value, features, updated_at: r.updatedAt }
  },
  fromRow: (r) => {
    // A realtime UPDATE may arrive without the jsonb (TOAST, or the no-op
    // update the LWW trigger emits). Never let that wipe the local snapshot:
    // throwing makes the engine skip the event; the next pull reconciles.
    const value = asInterestValue(r.value)
    const features = sanitizeFeatures(r.features)
    if (value === null || !features) throw new Error('event_interest: bad row')
    return { id: r.id, value, features, updatedAt: Number(r.updated_at) }
  },
}

const engine = createCloudSync({
  projectId: 'events',
  tables: [eventInterestTable],
})

// --- Local mutations (used by the UI; safe with or without sync) -----------

/** A write stamp that is newer than now AND than every row it is compared with. */
function stamp(...prev: Array<number | undefined>): number {
  return Math.max(Date.now(), ...prev.map((p) => (p ?? 0) + 1))
}

export interface TapResult {
  /** Events this tap hid. */
  hidden: number
  /** Is the tapped state on now? */
  on: boolean
  /** Put every signal and mark the tap changed back as it was. */
  undo: () => Promise<void>
}

interface Tap {
  /** One stamp for everything the tap writes, newer than all it may replace. */
  at: number
  /** The mark the page shows on the event (it may be stored under an older id, markState.ts). */
  mark: EventMark | undefined
  /** The +1 signals of the event, under its id or the older one. */
  likes: string[]
  signal: EventInterest | undefined
  /** The hidden marks the event's 👎 made. */
  own: string[]
  /** The hidden marks made together with this one (the dates of one activity), itself included. */
  together: string[]
}

const inTx = <T>(run: () => Promise<T>) => db.transaction('rw', db.eventInterest, db.eventMarks, db.outbox, run)
const present = <T>(rows: (T | undefined)[]): T[] => rows.filter((r) => r !== undefined)

/** Runs a tap on `e` (and its other `dates`) in one transaction, and builds its Undo from the rows as they were. */
async function tap(
  e: EventItem,
  dates: readonly EventItem[],
  shownId: string | undefined,
  act: (t: Tap) => Promise<{ hidden?: number; on: boolean }>,
): Promise<TapResult> {
  if (!isValidMarkId(e.id)) return { hidden: 0, on: false, undo: async () => {} }
  const own = [...new Set([e.id, ...(shownId ? [shownId] : [])])]
  let ids: string[] = []
  let marks: EventMark[] = []
  let signals: EventInterest[] = []
  const done = await inTx(async () => {
    signals = present(await db.eventInterest.bulkGet(own))
    const signal = signals.find((s) => s.id === e.id)
    const linked = signal?.value === -1 ? await db.eventMarks.where('updatedAt').equals(signal.updatedAt).toArray() : []
    const mark = (await db.eventMarks.get(e.id)) ?? (shownId ? await db.eventMarks.get(shownId) : undefined)
    const together =
      mark?.state === 'hidden'
        ? (await db.eventMarks.where('updatedAt').equals(mark.updatedAt).toArray())
            .filter((m) => m.state === 'hidden' && repeatKey(m.event) === repeatKey(mark.event))
            .map((m) => m.id)
        : []
    ids = [...new Set([...own, ...dates.map((d) => d.id), ...linked.map((m) => m.id), ...together])]
    marks = present(await db.eventMarks.bulkGet(ids))
    return act({
      at: stamp(...marks.map((m) => m.updatedAt), ...signals.map((s) => s.updatedAt)),
      mark,
      likes: signals.filter((s) => s.value === 1).map((s) => s.id),
      signal,
      own: linked.filter((m) => m.state === 'hidden').map((m) => m.id),
      together,
    })
  })
  return { hidden: 0, ...done, undo: () => putBack(ids, marks, own, signals) }
}

/**
 * Undo. Restored rows get fresh stamps, so the server's last-writer-wins takes
 * them; rows that shared a stamp share the new one too (the 👎 rule above).
 * Rows the tap did not change are not written.
 */
function putBack(ids: string[], marks: EventMark[], signalIds: string[], signals: EventInterest[]): Promise<void> {
  return inTx(async () => {
    const curMarks = present(await db.eventMarks.bulkGet(ids))
    const curSignals = present(await db.eventInterest.bulkGet(signalIds))
    const now = [curMarks, curSignals].map((rows) => new Map(rows.map((r) => [r.id, r.updatedAt])))
    const old = [marks, signals].flatMap((rows, i) =>
      rows.filter((r) => now[i]?.get(r.id) !== r.updatedAt).map((r) => r.updatedAt),
    )
    const base = stamp(...old, ...curMarks.map((m) => m.updatedAt), ...curSignals.map((s) => s.updatedAt))
    const order = [...new Set(old)].sort((a, b) => a - b)
    const fresh = <T extends { updatedAt: number }>(rows: T[]): T[] =>
      rows
        .filter((r) => order.includes(r.updatedAt))
        .map((r) => ({ ...r, updatedAt: base + order.indexOf(r.updatedAt) }))
    const kept = (rows: { id: string }[]) => new Set(rows.map((r) => r.id))
    const [keptMarks, keptSignals] = [kept(marks), kept(signals)]
    await removeEventMarks(curMarks.filter((m) => !keptMarks.has(m.id)).map((m) => m.id))
    await engine.removeMany(
      'event_interest',
      curSignals.filter((s) => !keptSignals.has(s.id)).map((s) => s.id),
    )
    await restoreEventMarks(fresh(marks))
    await engine.upsertMany('event_interest', fresh(signals))
  })
}

const putSignal = (e: EventItem, value: InterestValue, updatedAt: number) =>
  engine.upsert('event_interest', { id: e.id, value, features: interestFeatures(e), updatedAt })

/** The mark moved to the event's own id: the one under the old id goes, unless it still hides other dates. */
async function dropReplaced(e: EventItem, mark: EventMark | undefined): Promise<void> {
  if (mark && mark.id !== e.id && mark.state !== 'hidden') await removeEventMarks([mark.id])
}

/** Hides the `picked` events and their other `dates` with one stamp. Dates already hidden, saved or "Ci vado" stay as they are. */
async function hideAll(picked: readonly EventItem[], dates: readonly EventItem[], at: number): Promise<number> {
  const ids = [...new Set([...picked, ...dates].map((e) => e.id))]
  const state = new Map(present(await db.eventMarks.bulkGet(ids)).map((m) => [m.id, m.state]))
  const liked = new Set(present(await db.eventInterest.bulkGet(ids)).flatMap((s) => (s.value === 1 ? [s.id] : [])))
  const out = new Map(picked.filter((e) => state.get(e.id) !== 'hidden').map((e) => [e.id, e]))
  for (const d of dates) if (!state.has(d.id) && !liked.has(d.id)) out.set(d.id, d)
  await putEventMarks([...out.values()], 'hidden', at)
  return out.size
}

/** ★: save the event and learn from it, or take both back. `shownId`: the id its mark is stored under. */
export function toggleSaved(e: EventItem, shownId?: string): Promise<TapResult> {
  return tap(e, [], shownId, async ({ at, mark, likes, own }) => {
    if (isSaved(mark, likes.length > 0)) {
      if (mark?.state === 'saved') await removeEventMarks([mark.id])
      await engine.removeMany('event_interest', likes)
      return { on: false }
    }
    await removeEventMarks(own)
    if (mark?.state !== 'going') {
      await putEventMarks([e], 'saved', at)
      await dropReplaced(e, mark)
    }
    if (!isManual(e)) await putSignal(e, 1, at)
    return { on: true }
  })
}

/** "Ci vado", or back to what it was before: saved when it was, else nothing. */
export function toggleGoing(e: EventItem, shownId?: string): Promise<TapResult> {
  return tap(e, [], shownId, async ({ at, mark, likes }) => {
    if (mark?.state === 'going') {
      await removeEventMarks([mark.id])
      if (likes.length > 0) await putEventMarks([e], 'saved', at)
      return { on: false }
    }
    await putEventMarks([e], 'going', at)
    await dropReplaced(e, mark)
    // A ★ from the old version is only in the mark this one replaces: keep it as a signal.
    if (mark?.state === 'saved' && likes.length === 0 && !isManual(e)) await putSignal(e, 1, at)
    return { on: true }
  })
}

/** 👎: learn from it and hide the event with its other `dates`; again: forget it and bring them back. */
export function toggleDislike(e: EventItem, dates: readonly EventItem[], shownId?: string): Promise<TapResult> {
  return tap(e, dates, shownId, async ({ at, mark, signal, own }) => {
    if (signal?.value === -1) {
      await removeEventMarks(own)
      await engine.remove('event_interest', e.id)
      return { on: false }
    }
    const hidden = await hideAll([e], dates, at)
    await dropReplaced(e, mark)
    await putSignal(e, -1, at)
    return { hidden, on: true }
  })
}

/** Nascondi: hide the event with its other `dates`, or show again the ones hidden together. Teaches nothing. */
export function toggleHidden(e: EventItem, dates: readonly EventItem[], shownId?: string): Promise<TapResult> {
  return tap(e, dates, shownId, async ({ at, mark, together }) => {
    if (mark?.state === 'hidden') {
      await removeEventMarks(together)
      return { on: false }
    }
    const hidden = await hideAll([e], dates, at)
    await dropReplaced(e, mark)
    return { hidden, on: true }
  })
}

/** Hide several picked events, with their other `dates`, in one go: one stamp, one Undo. */
export async function hideEvents(picked: readonly EventItem[], dates: readonly EventItem[]): Promise<TapResult> {
  const [first] = picked
  if (!first) return { hidden: 0, on: false, undo: async () => {} }
  return tap(first, [...picked, ...dates], undefined, async ({ at }) => ({
    hidden: await hideAll(picked, dates, at),
    on: true,
  }))
}

/**
 * An event that lives on under a new id (moved to another day, merged with
 * another source's copy): its mark, and the 👍 / 👎 with it, move to that id.
 * Done while the old date is still ahead, because later the two can no longer
 * be told from two dates of the same thing. Stamps are kept, so a 👎 still
 * owns the hide it made. Every device may run it: the result is the same.
 */
export async function adoptMovedMarks(now = Date.now()): Promise<number> {
  const moved = movedMarks((await loadMarked(now)).marked)
  for (const { mark, event } of moved) {
    await db.transaction('rw', db.eventInterest, db.eventMarks, db.outbox, async () => {
      const cur = await db.eventMarks.get(mark.id)
      if (cur?.updatedAt !== mark.updatedAt) return // tapped meanwhile
      await moveEventMark(mark, event)
      const signal = await db.eventInterest.get(mark.id)
      if (!signal || (await db.eventInterest.get(event.id))) return
      await engine.upsert('event_interest', { ...signal, id: event.id })
      await engine.remove('event_interest', mark.id)
    })
  }
  return moved.length
}

/**
 * "Reset what was learned" on /events/interests: delete EVERY signal (one
 * tombstone each, so it propagates). Marks stay: a 👎's hide stays a hide,
 * saved stays saved, and an event that is saved only through its signal gets
 * its mark first. Returns how many signals were deleted.
 */
export async function clearAllInterest(): Promise<number> {
  const marked = new Set((await db.eventMarks.toCollection().primaryKeys()) as string[])
  const { marked: resolved } = await loadMarked(Date.now(), { likes: true })
  const onlyLiked = resolved.filter((m) => m.mark.state === 'saved' && !marked.has(m.mark.id))
  await putEventMarks(
    onlyLiked.map((m) => m.event),
    'saved',
    stamp(),
  )
  const ids = (await db.eventInterest.toCollection().primaryKeys()) as string[]
  await engine.removeMany('event_interest', ids)
  return ids.length
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine

/** Bound React hook: this engine's live SyncStatus. */
