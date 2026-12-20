import {
  db,
  type LifeAnswer,
  type LifeCheckinEntry,
  type LifeChoreEntry,
  type LifeChoreValue,
  type LifeEntry,
  type LifeFocusEntry,
  type LifePlaybookEntry,
  type LifePlaybookLevel,
  type LifeSentEntry,
  type LifeSundayEntry,
  type LifeTrackerEntry,
  type LifeWhyEntry,
} from './db'
import {
  LIFE_CAPS,
  cancelChoreValue,
  dayKey,
  entryId,
  isEnergy,
  planChoreImport,
  toggleChoreValue,
} from '../projects/life/model'
import { sync as engine } from './lifeSync'

// Life sync: writes to life_entries (chores, tracker and playbook +1s, focus
// done, Sunday answers, whys, check-ins, tasks sent). Ideas and upgrades are in
// lifeSync.lists.ts. Re-exported by lifeSync.ts.
// The engine is created in lifeSync.ts (the project's one *Sync.ts wrapper);
// this import is circular on purpose and only used inside function bodies,
// never at module load, so either module may be loaded first.

/**
 * Apply a chores snapshot (the /oggi link, already validated): upsert each
 * chore by ref, delete the ones no longer in it. See planChoreImport.
 */
export async function importChores(week: string, chores: readonly LifeChoreValue[]): Promise<void> {
  const existing = (await db.lifeEntries.filter((e) => e.kind === 'chore').toArray()) as LifeChoreEntry[]
  const { upserts, deletes } = planChoreImport(existing, chores, week, dayKey(new Date()), Date.now())
  for (const e of upserts) await engine.upsert('life_entries', e)
  for (const id of deletes) await engine.remove('life_entries', id)
}

/** Tick / untick a chore (a recurring one also moves its counter). Returns the new `done` (null if gone). */
export async function toggleChore(id: string): Promise<boolean | null> {
  const row = await db.lifeEntries.get(id)
  if (!row || row.kind !== 'chore') return null
  const value = toggleChoreValue(row.value, dayKey(new Date()))
  await engine.upsert('life_entries', { ...row, value, updatedAt: Date.now() })
  return value.done
}

/** Cancel / restore a chore for today (Things-style). Returns false if gone or already done. */
export async function toggleChoreCancelled(id: string): Promise<boolean> {
  const row = await db.lifeEntries.get(id)
  if (!row || row.kind !== 'chore') return false
  const value = cancelChoreValue(row.value, dayKey(new Date()))
  if (value === row.value) return false
  await engine.upsert('life_entries', { ...row, value, updatedAt: Date.now() })
  return true
}

export interface LogTrackerOptions {
  /** Local day key to log on; defaults to today. */
  day?: string
  /** Energy before/after, integers 1–5 (only for trackers with energy: true). */
  energyBefore?: number
  energyAfter?: number
}

function energyValue(opts: { energyBefore?: number | undefined; energyAfter?: number | undefined }) {
  const value: LifeTrackerEntry['value'] = {}
  if (opts.energyBefore !== undefined) {
    if (!isEnergy(opts.energyBefore)) throw new Error('energyBefore must be an integer 1–5')
    value.energyBefore = opts.energyBefore
  }
  if (opts.energyAfter !== undefined) {
    if (!isEnergy(opts.energyAfter)) throw new Error('energyAfter must be an integer 1–5')
    value.energyAfter = opts.energyAfter
  }
  return value
}

/** A tracker +1: a new append-only row. Returns it (keep it for Undo). */
export async function logTracker(
  week: string,
  trackerId: string,
  opts: LogTrackerOptions = {},
): Promise<LifeTrackerEntry> {
  const now = Date.now()
  const entry: LifeTrackerEntry = {
    id: crypto.randomUUID(),
    week,
    kind: 'tracker',
    ref: trackerId,
    day: opts.day ?? dayKey(new Date()),
    value: energyValue(opts),
    createdAt: now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
  return entry
}

/**
 * "Used it today" for the week's playbook practice: a new append-only row
 * (like a tracker +1; random id, deleted on Undo). The optional note is
 * trimmed and capped at LIFE_CAPS.playbookNote (throws if longer).
 */
export async function logPlaybook(
  week: string,
  opts: { day?: string; note?: string; level?: LifePlaybookLevel | undefined } = {},
): Promise<LifePlaybookEntry> {
  const note = (opts.note ?? '').trim()
  if (note.length > LIFE_CAPS.playbookNote) throw new Error(`Keep the note under ${LIFE_CAPS.playbookNote} characters`)
  const now = Date.now()
  const entry: LifePlaybookEntry = {
    id: crypto.randomUUID(),
    week,
    kind: 'playbook',
    ref: 'playbook',
    day: opts.day ?? dayKey(new Date()),
    value: { ...(note ? { note } : {}), ...(opts.level ? { level: opts.level } : {}) },
    createdAt: now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
  return entry
}

/** Set, replace or clear (empty) the note of an existing playbook use. */
export async function setPlaybookNote(entry: LifePlaybookEntry, noteIn: string): Promise<void> {
  const note = noteIn.trim()
  if (note.length > LIFE_CAPS.playbookNote) throw new Error(`Keep the note under ${LIFE_CAPS.playbookNote} characters`)
  await engine.upsert('life_entries', {
    ...entry,
    value: { ...(note ? { note } : {}), ...(entry.value.level ? { level: entry.value.level } : {}) },
    updatedAt: Date.now(),
  })
}

/** Set (or replace) the energy pair on an existing tracker +1. */
export async function setTrackerEnergy(
  entry: LifeTrackerEntry,
  energy: { energyBefore?: number; energyAfter?: number },
): Promise<void> {
  await engine.upsert('life_entries', {
    ...entry,
    value: energyValue({ ...entry.value, ...energy }),
    updatedAt: Date.now(),
  })
}

/** Remove a tracker or playbook +1 (Undo). Only those append-only rows are ever deleted. */
export async function removeTrackerEntry(id: string): Promise<void> {
  await engine.remove('life_entries', id)
}

/** Put a removed entry back with the same id (the Undo of an Undo). */
export async function restoreEntry(entry: LifeEntry): Promise<void> {
  await engine.upsert('life_entries', { ...entry, updatedAt: Date.now() })
}

async function existing<E extends LifeEntry>(id: string): Promise<E | undefined> {
  return (await db.lifeEntries.get(id)) as E | undefined
}

/** Mark a focus item done / not done for the week. */
export async function setFocusDone(week: string, focusId: string, done: boolean): Promise<void> {
  const id = entryId(week, 'focus', focusId)
  const prev = await existing<LifeFocusEntry>(id)
  const now = Date.now()
  const entry: LifeFocusEntry = {
    id,
    week,
    kind: 'focus',
    ref: focusId,
    day: dayKey(new Date()),
    value: { done },
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
}

/** Cancel / restore a focus item (Things-style: kept, struck through, out of the counts). */
export async function toggleFocusCancelled(week: string, focusId: string): Promise<void> {
  const id = entryId(week, 'focus', focusId)
  const prev = await existing<LifeFocusEntry>(id)
  const now = Date.now()
  const entry: LifeFocusEntry = {
    id,
    week,
    kind: 'focus',
    ref: focusId,
    day: dayKey(new Date()),
    value: prev?.value.cancelled ? { done: false } : { done: false, cancelled: true },
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
}

/** Flip a focus item's done state. Returns the new state. */
export async function toggleFocus(week: string, focusId: string): Promise<boolean> {
  const prev = await existing<LifeFocusEntry>(entryId(week, 'focus', focusId))
  const done = !(prev?.value.done ?? false)
  await setFocusDone(week, focusId, done)
  return done
}

/**
 * Save the answer to a Sunday question (null clears it). The caller checks
 * the answer against the question type with validateAnswer() from model.ts.
 */
export async function setSundayAnswer(week: string, questionId: string, answer: LifeAnswer): Promise<void> {
  const id = entryId(week, 'sunday', questionId)
  const prev = await existing<LifeSundayEntry>(id)
  const now = Date.now()
  const entry: LifeSundayEntry = {
    id,
    week,
    kind: 'sunday',
    ref: questionId,
    day: dayKey(new Date()),
    value: { answer },
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
}

/**
 * Spock test: why a habit missed its weekly target. A keyed entry
 * (`${week}:why:${trackerId}`), updated in place; an empty reason clears it
 * (the row is kept with an empty reason, so two devices converge by LWW).
 */
export async function setWhy(week: string, trackerId: string, reasonIn: string): Promise<void> {
  const reason = reasonIn.trim()
  if (reason.length > LIFE_CAPS.whyReason) throw new Error(`Keep the reason under ${LIFE_CAPS.whyReason} characters`)
  const id = entryId(week, 'why', trackerId)
  const prev = await existing<LifeWhyEntry>(id)
  if (!prev && !reason) return
  const now = Date.now()
  const entry: LifeWhyEntry = {
    id,
    week,
    kind: 'why',
    ref: trackerId,
    day: dayKey(new Date()),
    value: { reason },
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
}

export interface CheckinInput {
  done: boolean
  /** Optional note; trimmed, empty/omitted clears it. ≤ LIFE_CAPS.checkinNote chars. */
  note?: string | null
}

/**
 * Mark a check-in done / not done, with an optional note. A keyed toggle
 * (`${week}:checkin:${checkinId}`): updated in place, never deleted. Throws
 * if the note is over LIFE_CAPS.checkinNote characters (the UI caps the
 * input with maxLength, so this is a backstop). Returns the saved entry.
 */
export async function setCheckin(week: string, checkinId: string, input: CheckinInput): Promise<LifeCheckinEntry> {
  const note = (input.note ?? '').trim()
  if (note.length > LIFE_CAPS.checkinNote) {
    throw new Error(`Keep the note under ${LIFE_CAPS.checkinNote} characters`)
  }
  const id = entryId(week, 'checkin', checkinId)
  const prev = await existing<LifeCheckinEntry>(id)
  const now = Date.now()
  const value: LifeCheckinEntry['value'] = { done: input.done === true }
  if (note) value.note = note
  const entry: LifeCheckinEntry = {
    id,
    week,
    kind: 'checkin',
    ref: checkinId,
    day: dayKey(new Date()),
    value,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
  return entry
}

/**
 * Mark tasks as sent to Things (or not, for "Resend selected"), in one
 * transaction. "Sent" only means the things:// link was opened.
 */
export async function markTasksSent(week: string, taskIds: string[], sent = true): Promise<void> {
  if (taskIds.length === 0) return
  const now = Date.now()
  const today = dayKey(new Date())
  const ids = taskIds.map((t) => entryId(week, 'sent', t))
  const prev = (await db.lifeEntries.bulkGet(ids)) as (LifeSentEntry | undefined)[]
  const rows = taskIds.map((taskId, i): LifeSentEntry => ({
    id: ids[i] ?? entryId(week, 'sent', taskId),
    week,
    kind: 'sent',
    ref: taskId,
    day: today,
    // Every send is recorded (last 10), so a resend of a batch that had in
    // fact worked shows up as a duplicate instead of hiding the first one.
    value: {
      sent,
      sends: sent ? [...(prev[i]?.value.sends ?? []), now].slice(-10) : (prev[i]?.value.sends ?? []),
    },
    createdAt: prev[i]?.createdAt ?? now,
    updatedAt: now,
  }))
  await engine.upsertMany('life_entries', rows)
}
