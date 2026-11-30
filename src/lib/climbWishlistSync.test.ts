import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { ClimbWish } from './db'
import {
  addClimbWish,
  addClimbWishTag,
  clearClosedClimbWishes,
  deleteClimbWish,
  MAX_TAGS,
  MAX_TAG_LENGTH,
  normalizeTag,
  climbWishlistTable,
  removeClimbWishTag,
  restoreClimbWish,
  toggleClosed,
  updateClimbWishNotes,
  updateClimbWishText,
} from './climbWishlistSync'

// Vie da fare writers: local-first (Dexie + outbox, no session needed).

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const only = async (): Promise<ClimbWish> => {
  const all = await db.climbWishlist.toArray()
  expect(all).toHaveLength(1)
  return all[0]!
}

describe('climb wishlist', () => {
  it('round-trips a row; server nulls and bigint strings are tolerated', () => {
    const place: ClimbWish = {
      id: 'p1',
      text: 'La Dura Dura',
      notes: 'via Roma',
      tags: ['oliana'],
      closed: true,
      createdAt: 1,
      updatedAt: 2,
    }
    const row = climbWishlistTable.toRow(place)
    expect(row).toEqual({
      id: 'p1',
      text: 'La Dura Dura',
      notes: 'via Roma',
      tags: ['oliana'],
      closed: true,
      created_at: 1,
      updated_at: 2,
    })
    expect(climbWishlistTable.fromRow(row)).toEqual(place)
    const odd = { ...row, tags: null, notes: null, created_at: '1', updated_at: '2' } as unknown as Parameters<
      typeof climbWishlistTable.fromRow
    >[0]
    expect(climbWishlistTable.fromRow(odd)).toMatchObject({ tags: [], notes: '', createdAt: 1, updatedAt: 2 })
  })

  it('normalizes tags', () => {
    expect(normalizeTag('  Oliana  ')).toBe('oliana')
    expect(normalizeTag('  ')).toBeNull()
    expect(normalizeTag('x'.repeat(MAX_TAG_LENGTH + 1))).toBeNull()
  })

  it('adds, edits against the stored row, tags, toggles, deletes and restores', async () => {
    await addClimbWish('   ')
    expect(await db.climbWishlist.count()).toBe(0)
    await addClimbWish('  La Dura Dura ')
    const stale = await only()
    expect(stale).toMatchObject({ text: 'La Dura Dura', closed: false, tags: [] })
    await updateClimbWishNotes(stale, 'via Roma')
    await toggleClosed(stale)
    await updateClimbWishText(stale, 'La Dura Dura 2')
    expect(await only()).toMatchObject({ text: 'La Dura Dura 2', notes: 'via Roma', closed: true })

    await addClimbWishTag(await only(), 'Bar')
    await addClimbWishTag(await only(), 'BAR')
    for (let i = 0; i < MAX_TAGS + 2; i++) await addClimbWishTag(await only(), `tag ${i}`)
    expect((await only()).tags).toHaveLength(MAX_TAGS)
    await removeClimbWishTag(await only(), 'bar')
    expect((await only()).tags).not.toContain('bar')

    const place = await only()
    await deleteClimbWish(place.id)
    expect(await db.climbWishlist.count()).toBe(0)
    await restoreClimbWish(place)
    expect((await only()).id).toBe(place.id)
  })

  it('clears the closed places only', async () => {
    await addClimbWish('A')
    await addClimbWish('B')
    const a = (await db.climbWishlist.toArray()).find((p) => p.text === 'A')!
    await toggleClosed(a)
    await clearClosedClimbWishes()
    expect((await db.climbWishlist.toArray()).map((p) => p.text)).toEqual(['B'])
  })
})
