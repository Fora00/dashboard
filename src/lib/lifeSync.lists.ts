import type {
  LifeIdeaEntry,
  LifeIdeaStatus,
  LifeNoteEntry,
  LifeNoteTarget,
  LifeUpgradeEntry,
  LifeUpgradeSize,
  LifeUpgradeStatus,
} from './db'
import { LIFE_CAPS, dayKey } from '../projects/life/model'
import { sync as engine } from './lifeSync'

// Life sync: the two free lists kept in life_entries, habit ideas and the
// upgrade list. Re-exported by lifeSync.ts.
// The engine is created in lifeSync.ts (the project's one *Sync.ts wrapper);
// this import is circular on purpose and only used inside function bodies,
// never at module load, so either module may be loaded first.

/** Add an idea for a habit (status 'open'). Blank text is ignored (returns null). */
export async function addIdea(week: string, trackerId: string, textIn: string): Promise<LifeIdeaEntry | null> {
  const text = textIn.trim()
  if (!text) return null
  if (text.length > LIFE_CAPS.ideaText) throw new Error(`Keep the idea under ${LIFE_CAPS.ideaText} characters`)
  const now = Date.now()
  const entry: LifeIdeaEntry = {
    id: crypto.randomUUID(),
    week,
    kind: 'idea',
    ref: trackerId,
    day: dayKey(new Date()),
    value: { text, status: 'open' },
    createdAt: now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
  return entry
}

/** Change an idea's text and/or status. An empty text is ignored (use removeIdea). */
export async function updateIdea(
  entry: LifeIdeaEntry,
  change: { text?: string; status?: LifeIdeaStatus },
): Promise<void> {
  const text = change.text === undefined ? entry.value.text : change.text.trim()
  if (!text) return
  if (text.length > LIFE_CAPS.ideaText) throw new Error(`Keep the idea under ${LIFE_CAPS.ideaText} characters`)
  const status = change.status ?? entry.value.status
  if (text === entry.value.text && status === entry.value.status) return
  await engine.upsert('life_entries', {
    ...entry,
    value: { text, status },
    updatedAt: Date.now(),
  })
}

/** Delete an idea for real. */
export async function removeIdea(id: string): Promise<void> {
  await engine.remove('life_entries', id)
}

/**
 * Upgrade list: add an item (status 'open'; size defaults to 'quick'). Blank
 * text is ignored (returns null). `week` is the week it is added in.
 */
export async function addUpgrade(
  week: string,
  textIn: string,
  size: LifeUpgradeSize = 'quick',
): Promise<LifeUpgradeEntry | null> {
  const text = textIn.trim()
  if (!text) return null
  if (text.length > LIFE_CAPS.upgradeText) throw new Error(`Keep it under ${LIFE_CAPS.upgradeText} characters`)
  const now = Date.now()
  const day = dayKey(new Date())
  const entry: LifeUpgradeEntry = {
    id: crypto.randomUUID(),
    week,
    kind: 'upgrade',
    ref: 'upgrade',
    day,
    value: { text, size, status: 'open' },
    createdAt: now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
  return entry
}

/**
 * Change an upgrade's text, size and/or status. Setting 'done' stamps `doneAt`
 * (today, or `doneAt`); leaving 'done' (undo, drop) clears it. An empty text is
 * ignored (use removeUpgrade). A no-op writes nothing.
 */
export async function updateUpgrade(
  entry: LifeUpgradeEntry,
  change: {
    text?: string
    size?: LifeUpgradeSize
    status?: LifeUpgradeStatus
    doneAt?: string
  },
): Promise<void> {
  const text = change.text === undefined ? entry.value.text : change.text.trim()
  if (!text) return
  if (text.length > LIFE_CAPS.upgradeText) throw new Error(`Keep it under ${LIFE_CAPS.upgradeText} characters`)
  const size = change.size ?? entry.value.size
  const status = change.status ?? entry.value.status
  const value: LifeUpgradeEntry['value'] = { text, size, status }
  if (status === 'done') {
    const doneAt = entry.value.status === 'done' ? entry.value.doneAt : (change.doneAt ?? dayKey(new Date()))
    if (doneAt) value.doneAt = doneAt
  }
  if (
    value.text === entry.value.text &&
    value.size === entry.value.size &&
    value.status === entry.value.status &&
    value.doneAt === entry.value.doneAt
  )
    return
  await engine.upsert('life_entries', {
    ...entry,
    value,
    updatedAt: Date.now(),
  })
}

/** Delete an upgrade for real. */
export async function removeUpgrade(id: string): Promise<void> {
  await engine.remove('life_entries', id)
}

// --- Notes for later (OF7) -------------------------------------------------

/** Add a note for /settimana or /month. Empty text is ignored (returns null). */
export async function addNote(week: string, textIn: string, target: LifeNoteTarget): Promise<LifeNoteEntry | null> {
  const text = textIn.trim()
  if (!text) return null
  if (text.length > LIFE_CAPS.noteText) throw new Error(`Keep it under ${LIFE_CAPS.noteText} characters`)
  const now = Date.now()
  const entry: LifeNoteEntry = {
    id: crypto.randomUUID(),
    week,
    kind: 'note',
    ref: 'note',
    day: dayKey(new Date()),
    value: { text, target, done: false },
    createdAt: now,
    updatedAt: now,
  }
  await engine.upsert('life_entries', entry)
  return entry
}

/** Tick / untick a note, or move it to the other target. A no-op writes nothing. */
export async function updateNote(
  entry: LifeNoteEntry,
  change: { done?: boolean; target?: LifeNoteTarget },
): Promise<void> {
  const value = { ...entry.value, ...change }
  if (value.done === entry.value.done && value.target === entry.value.target) return
  await engine.upsert('life_entries', { ...entry, value, updatedAt: Date.now() })
}

/** Delete a note for real. */
export async function removeNote(id: string): Promise<void> {
  await engine.remove('life_entries', id)
}
