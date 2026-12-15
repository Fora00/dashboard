import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { CucinaFoodNote } from './db'
import {
  cucinaFoodNotesTable,
  favouriteIds,
  filterFavourites,
  MAX_FOOD_ID_LENGTH,
  MAX_NOTE_LENGTH,
  saveFoodNote,
  toggleFavourite,
} from './cucinaNotesSync'

// Cucina favourites and notes (CU7): local-first (Dexie + outbox, no session needed).

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const ops = async () => (await db.outbox.toArray()).map((o) => `${o.table} ${o.op} ${o.rowId}`)

describe('row mapping', () => {
  it('round-trips a row', () => {
    const n: CucinaFoodNote = { id: 'mele', favourite: true, note: 'Renetta per la torta', updatedAt: 5 }
    const row = cucinaFoodNotesTable.toRow(n)
    expect(row).toEqual({ id: 'mele', favourite: true, note: 'Renetta per la torta', updated_at: 5 })
    expect(cucinaFoodNotesTable.fromRow(row)).toEqual(n)
  })

  it('reads a null note from the server as empty', () => {
    const r = { id: 'pere', favourite: false, note: null as unknown as string, updated_at: '7' as unknown as number }
    expect(cucinaFoodNotesTable.fromRow(r)).toEqual({ id: 'pere', favourite: false, note: '', updatedAt: 7 })
  })
})

describe('toggleFavourite', () => {
  it('stars a food with no row yet, then un-stars it (the row stays)', async () => {
    await toggleFavourite('mele')
    expect(await db.cucinaFoodNotes.get('mele')).toMatchObject({ favourite: true, note: '' })
    expect(await ops()).toEqual(['cucina_food_notes upsert mele'])
    await toggleFavourite('mele')
    expect(await db.cucinaFoodNotes.get('mele')).toMatchObject({ favourite: false })
    expect(await db.cucinaFoodNotes.count()).toBe(1)
  })

  it('keeps the note when the star changes', async () => {
    await saveFoodNote('mele', 'dal contadino')
    await toggleFavourite('mele')
    expect(await db.cucinaFoodNotes.get('mele')).toMatchObject({ favourite: true, note: 'dal contadino' })
  })

  it('ignores an empty or too long id', async () => {
    await toggleFavourite('')
    await toggleFavourite('x'.repeat(MAX_FOOD_ID_LENGTH + 1))
    expect(await db.cucinaFoodNotes.count()).toBe(0)
    expect(await ops()).toEqual([])
  })
})

describe('saveFoodNote', () => {
  it('saves, caps, and skips an unchanged note', async () => {
    await saveFoodNote('pere', 'x'.repeat(MAX_NOTE_LENGTH + 10))
    const saved = await db.cucinaFoodNotes.get('pere')
    expect(saved?.note).toHaveLength(MAX_NOTE_LENGTH)
    expect(saved?.favourite).toBe(false)
    const before = saved!.updatedAt
    await saveFoodNote('pere', 'x'.repeat(MAX_NOTE_LENGTH))
    expect((await db.cucinaFoodNotes.get('pere'))!.updatedAt).toBe(before)
  })

  it('writes nothing for an empty note on a food with no row', async () => {
    await saveFoodNote('pere', '')
    expect(await db.cucinaFoodNotes.count()).toBe(0)
  })

  it('keeps the star when the note changes, and clears to an empty note', async () => {
    await toggleFavourite('pere')
    await saveFoodNote('pere', 'mature in 2 giorni')
    await saveFoodNote('pere', '')
    expect(await db.cucinaFoodNotes.get('pere')).toMatchObject({ favourite: true, note: '' })
  })
})

describe('favourites filter', () => {
  const foods = [{ id: 'mele' }, { id: 'pere' }, { id: 'kiwi' }]
  const notes: CucinaFoodNote[] = [
    { id: 'kiwi', favourite: true, note: '', updatedAt: 1 },
    { id: 'pere', favourite: false, note: 'nota', updatedAt: 1 },
    { id: 'mele', favourite: true, note: '', updatedAt: 1 },
  ]

  it('collects the starred ids only', () => {
    expect([...favouriteIds(notes)].sort()).toEqual(['kiwi', 'mele'])
  })

  it('keeps the list order, and is a no-op when off', () => {
    const favs = favouriteIds(notes)
    expect(filterFavourites(foods, favs, true).map((f) => f.id)).toEqual(['mele', 'kiwi'])
    expect(filterFavourites(foods, favs, false)).toEqual(foods)
    expect(filterFavourites(foods, new Set(), true)).toEqual([])
  })
})
