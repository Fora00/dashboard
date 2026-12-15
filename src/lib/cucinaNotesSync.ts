import { db, type CucinaFoodNote } from './db'
import { createCloudSync, type TableSync } from './cloudSync'

// Local-first sync for the Cucina glossary's favourites and notes (CU7), built
// on the generic engine in cloudSync.ts like giftIdeasSync.ts:
//   cucina_food_notes  one row per glossary food (id = the food id of
//                      src/projects/cucina/foods.ts): the star and one free note.
// OWNER ONLY (20261215120000_cucina_food_notes.sql, is_owner() on every
// operation). The glossary page itself is public: signed out, the star and the
// note work on this device only (Dexie); a guest signed in never sees them (the
// page hides them with useGuestViewer), and any push from a guest's device
// would be rejected and dead-lettered by the engine, which keeps the local row.
// Rows are never deleted: un-starring and clearing the note keep an empty row,
// so last-writer-wins needs no tombstones.

// Caps — MUST match supabase/migrations/20261215120000_cucina_food_notes.sql
// and the textarea's maxLength.
export const MAX_NOTE_LENGTH = 2000
export const MAX_FOOD_ID_LENGTH = 64

interface CucinaFoodNoteRow {
  id: string
  favourite: boolean
  note: string
  updated_at: number
}

export const cucinaFoodNotesTable: TableSync<CucinaFoodNote, CucinaFoodNoteRow> = {
  remote: 'cucina_food_notes',
  table: () => db.cucinaFoodNotes,
  columns: 'id, favourite, note, updated_at',
  realtime: true,
  updatedAt: (n) => n.updatedAt,
  toRow: (n) => ({
    id: n.id,
    favourite: Boolean(n.favourite),
    note: n.note ?? '',
    updated_at: n.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    favourite: Boolean(r.favourite),
    note: r.note ?? '',
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: 'cucina',
  tables: [cucinaFoodNotesTable],
})

// --- Pure helpers ---------------------------------------------------------

/** The ids of the starred foods. */
export function favouriteIds(notes: readonly CucinaFoodNote[]): Set<string> {
  return new Set(notes.filter((n) => n.favourite).map((n) => n.id))
}

/** Keep only the starred foods (order kept); `on` false = the list unchanged. */
export function filterFavourites<T extends { id: string }>(
  foods: readonly T[],
  favourites: ReadonlySet<string>,
  on: boolean,
): T[] {
  return on ? foods.filter((f) => favourites.has(f.id)) : [...foods]
}

// --- Local mutations (used by the UI; safe with or without sync) -----------

/**
 * Edit a food's row as stored right now (or a fresh empty one), not the
 * caller's copy: a note blur and a tap on the star in one gesture must not undo
 * each other (as patchIdea in giftIdeasSync.ts). No-op when nothing changes.
 */
async function patchNote(
  foodId: string,
  change: (current: CucinaFoodNote) => Partial<CucinaFoodNote> | null,
): Promise<void> {
  if (!foodId || foodId.length > MAX_FOOD_ID_LENGTH) return
  await db.transaction('rw', db.cucinaFoodNotes, db.outbox, async () => {
    const current = (await db.cucinaFoodNotes.get(foodId)) ?? { id: foodId, favourite: false, note: '', updatedAt: 0 }
    const patch = change(current)
    if (!patch) return
    await engine.upsert('cucina_food_notes', { ...current, ...patch, updatedAt: Date.now() })
  })
}

/** Star on/off. */
export async function toggleFavourite(foodId: string): Promise<void> {
  await patchNote(foodId, (c) => ({ favourite: !c.favourite }))
}

/** Save the free note (capped; skipped when unchanged, e.g. a blur with no edit). */
export async function saveFoodNote(foodId: string, note: string): Promise<void> {
  const next = note.slice(0, MAX_NOTE_LENGTH)
  await patchNote(foodId, (c) => (next !== c.note ? { note: next } : null))
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
