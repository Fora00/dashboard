import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { Place } from './db'
import {
  addPlace,
  addPlaceTag,
  clearVisitedPlaces,
  deletePlace,
  MAX_TAGS,
  MAX_TAG_LENGTH,
  normalizeTag,
  placesTable,
  removePlaceTag,
  restorePlace,
  toggleVisited,
  updatePlaceNotes,
  updatePlaceText,
} from './placesSync'

// Posti da provare writers: local-first (Dexie + outbox, no session needed).

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const only = async (): Promise<Place> => {
  const all = await db.places.toArray()
  expect(all).toHaveLength(1)
  return all[0]!
}

describe('places', () => {
  it('round-trips a row; server nulls and bigint strings are tolerated', () => {
    const place: Place = {
      id: 'p1',
      text: 'Da Gino',
      notes: 'via Roma',
      tags: ['ristorante'],
      visited: true,
      createdAt: 1,
      updatedAt: 2,
    }
    const row = placesTable.toRow(place)
    expect(row).toEqual({
      id: 'p1',
      text: 'Da Gino',
      notes: 'via Roma',
      tags: ['ristorante'],
      visited: true,
      created_at: 1,
      updated_at: 2,
    })
    expect(placesTable.fromRow(row)).toEqual(place)
    const odd = { ...row, tags: null, notes: null, created_at: '1', updated_at: '2' } as unknown as Parameters<
      typeof placesTable.fromRow
    >[0]
    expect(placesTable.fromRow(odd)).toMatchObject({ tags: [], notes: '', createdAt: 1, updatedAt: 2 })
  })

  it('normalizes tags', () => {
    expect(normalizeTag('  Ristorante  ')).toBe('ristorante')
    expect(normalizeTag('  ')).toBeNull()
    expect(normalizeTag('x'.repeat(MAX_TAG_LENGTH + 1))).toBeNull()
  })

  it('adds, edits against the stored row, tags, toggles, deletes and restores', async () => {
    await addPlace('   ')
    expect(await db.places.count()).toBe(0)
    await addPlace('  Da Gino ')
    const stale = await only()
    expect(stale).toMatchObject({ text: 'Da Gino', visited: false, tags: [] })
    await updatePlaceNotes(stale, 'via Roma')
    await toggleVisited(stale)
    await updatePlaceText(stale, 'Da Gino 2')
    expect(await only()).toMatchObject({ text: 'Da Gino 2', notes: 'via Roma', visited: true })

    await addPlaceTag(await only(), 'Bar')
    await addPlaceTag(await only(), 'BAR')
    for (let i = 0; i < MAX_TAGS + 2; i++) await addPlaceTag(await only(), `tag ${i}`)
    expect((await only()).tags).toHaveLength(MAX_TAGS)
    await removePlaceTag(await only(), 'bar')
    expect((await only()).tags).not.toContain('bar')

    const place = await only()
    await deletePlace(place.id)
    expect(await db.places.count()).toBe(0)
    await restorePlace(place)
    expect((await only()).id).toBe(place.id)
  })

  it('clears the visited places only', async () => {
    await addPlace('A')
    await addPlace('B')
    const a = (await db.places.toArray()).find((p) => p.text === 'A')!
    await toggleVisited(a)
    await clearVisitedPlaces()
    expect((await db.places.toArray()).map((p) => p.text)).toEqual(['B'])
  })
})
