import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { TarotReading } from './db'
import { MAX_CARDS, SPREADS } from '../projects/tarocchi/spreads'
import {
  MAX_NOTES_LENGTH,
  MAX_READING_CARDS,
  TAROT_SPREADS,
  MAX_QUESTION_LENGTH,
  addReading,
  deleteReading,
  restoreReading,
  tarotReadingsTable,
  updateReadingNotes,
} from './tarocchiSync'

// Tarocchi writers: local-first (Dexie + outbox, no session needed).

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

describe('tarocchi sync', () => {
  it('accepts exactly the spreads and the card count the page deals', () => {
    expect(SPREADS.map((s) => s.id).sort()).toEqual([...TAROT_SPREADS].sort())
    expect(MAX_CARDS).toBe(MAX_READING_CARDS)
  })

  it('round-trips a row; server nulls, unknown spreads and bigint strings are tolerated', () => {
    const reading: TarotReading = {
      id: 'r1',
      spread: 'three',
      question: 'Come va?',
      cards: [0, 13, 21],
      reversed: [false, true, false],
      notes: 'ok',
      createdAt: 1,
      updatedAt: 2,
    }
    const row = tarotReadingsTable.toRow(reading)
    expect(row).toEqual({
      id: 'r1',
      spread: 'three',
      question: 'Come va?',
      cards: [0, 13, 21],
      reversed: [false, true, false],
      notes: 'ok',
      created_at: 1,
      updated_at: 2,
    })
    expect(tarotReadingsTable.fromRow(row)).toEqual(reading)
    const odd = { ...row, spread: 'tarocco-strano', question: null, notes: null, created_at: '5', updated_at: '6' }
    expect(tarotReadingsTable.fromRow(odd as unknown as typeof row)).toMatchObject({
      spread: 'one',
      question: '',
      notes: '',
      createdAt: 5,
      updatedAt: 6,
    })
  })

  it('adds a reading with the draw, a trimmed and capped question, and queues it', async () => {
    const r = await addReading('yesno', `  ${'a'.repeat(MAX_QUESTION_LENGTH + 5)}  `, { cards: [7], reversed: [true] })
    const stored = await db.tarotReadings.get(r.id)
    expect(stored).toMatchObject({ spread: 'yesno', cards: [7], reversed: [true], notes: '' })
    expect(stored!.question).toHaveLength(MAX_QUESTION_LENGTH)
    expect(await db.outbox.count()).toBe(1)
  })

  it('updates notes (capped), skips a no-op, deletes and restores', async () => {
    const r = await addReading('one', '', { cards: [3], reversed: [false] })
    await updateReadingNotes(r.id, 'x'.repeat(MAX_NOTES_LENGTH + 1))
    const after = await db.tarotReadings.get(r.id)
    expect(after!.notes).toHaveLength(MAX_NOTES_LENGTH)
    expect(after!.updatedAt).toBeGreaterThanOrEqual(r.updatedAt)
    const stamp = after!.updatedAt
    await updateReadingNotes(r.id, after!.notes)
    expect((await db.tarotReadings.get(r.id))!.updatedAt).toBe(stamp)

    await deleteReading(r.id)
    expect(await db.tarotReadings.get(r.id)).toBeUndefined()
    await restoreReading(after!)
    expect((await db.tarotReadings.get(r.id))!.notes).toBe(after!.notes)
  })
})
