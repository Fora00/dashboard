import { db, type TarotReading, type TarotSpreadId } from './db'
import { createCloudSync, type TableSync } from './cloudSync'

// Local-first sync for Tarocchi (/tarocchi): the diary of readings, one row
// per reading (spread, question, cards with their orientation, notes).
// OWNER ONLY (20261201160000_tarocchi.sql, is_owner() on every operation),
// like Meal diary / Life: never invitable. On any other account's device every
// push is rejected and dead-lettered by the engine, which keeps the local row.

// Caps — MUST match supabase/migrations/20261201160000_tarocchi.sql and the
// inputs' maxLength.
export const MAX_QUESTION_LENGTH = 300
export const MAX_NOTES_LENGTH = 2000
export const MAX_READING_CARDS = 10
export const TAROT_SPREADS: readonly TarotSpreadId[] = ['one', 'three', 'yesno', 'celtic']

interface TarotReadingRow {
  id: string
  spread: string
  question: string
  cards: number[]
  reversed: boolean[]
  notes: string
  created_at: number
  updated_at: number
}

function spreadOf(raw: string): TarotSpreadId {
  return (TAROT_SPREADS as readonly string[]).includes(raw) ? (raw as TarotSpreadId) : 'one'
}

export const tarotReadingsTable: TableSync<TarotReading, TarotReadingRow> = {
  remote: 'tarot_readings',
  table: () => db.tarotReadings,
  columns: 'id, spread, question, cards, reversed, notes, created_at, updated_at',
  realtime: true,
  updatedAt: (r) => r.updatedAt,
  toRow: (r) => ({
    id: r.id,
    spread: r.spread,
    question: r.question ?? '',
    cards: r.cards ?? [],
    reversed: r.reversed ?? [],
    notes: r.notes ?? '',
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    spread: spreadOf(r.spread),
    question: r.question ?? '',
    cards: (r.cards ?? []).map(Number),
    reversed: (r.reversed ?? []).map(Boolean),
    notes: r.notes ?? '',
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: 'tarocchi',
  tables: [tarotReadingsTable],
})

// --- Local mutations (used by the UI; safe with or without sync) -----------

/** A reading just drawn, not saved: on its own it stays on the page (drawn for someone else). */
export function newReading(
  spread: TarotSpreadId,
  rawQuestion: string,
  draw: { cards: number[]; reversed: boolean[] },
): TarotReading {
  const now = Date.now()
  const n = Math.min(draw.cards.length, MAX_READING_CARDS)
  return {
    id: crypto.randomUUID(),
    spread,
    question: rawQuestion.trim().replace(/\s+/g, ' ').slice(0, MAX_QUESTION_LENGTH),
    cards: draw.cards.slice(0, n),
    reversed: draw.reversed.slice(0, n),
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
}

/** Save a reading to the diary. */
export async function saveReading(reading: TarotReading): Promise<void> {
  await engine.upsert('tarot_readings', reading)
}

/** Save a reading just drawn. Returns it (the page shows it right away). */
export async function addReading(...args: Parameters<typeof newReading>): Promise<TarotReading> {
  const reading = newReading(...args)
  await saveReading(reading)
  return reading
}

/** Notes on a reading; edits the stored row, not the caller's copy. */
export async function updateReadingNotes(id: string, notes: string): Promise<void> {
  const next = notes.slice(0, MAX_NOTES_LENGTH)
  await db.transaction('rw', db.tarotReadings, db.outbox, async () => {
    const current = await db.tarotReadings.get(id)
    if (!current || current.notes === next) return
    await engine.upsert('tarot_readings', { ...current, notes: next, updatedAt: Date.now() })
  })
}

export async function deleteReading(id: string): Promise<void> {
  await engine.remove('tarot_readings', id)
}

/** Undo a delete: the exact row back, with a fresh updatedAt so it wins. */
export async function restoreReading(reading: TarotReading): Promise<void> {
  await engine.upsert('tarot_readings', { ...reading, updatedAt: Date.now() })
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
