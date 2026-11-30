import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { GiftIdea } from './db'
import {
  addGiftIdea,
  addGiftPerson,
  addOccasion,
  deleteGiftIdea,
  deleteGiftPerson,
  giftIdeasTable,
  giftPeopleTable,
  MAX_NAME_LENGTH,
  MAX_OCCASION_LENGTH,
  MAX_OCCASIONS,
  MAX_PEOPLE_PER_IDEA,
  normalizeOccasion,
  normalizePersonName,
  removeOccasion,
  renameGiftPerson,
  restoreGiftIdea,
  restoreGiftPerson,
  setGiftPeople,
  toggleBought,
  toggleGiven,
  updateGiftNotes,
  updateGiftText,
} from './giftIdeasSync'

// Idee regalo writers: local-first (Dexie + outbox, no session needed).

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const only = async (): Promise<GiftIdea> => {
  const all = await db.giftIdeas.toArray()
  expect(all).toHaveLength(1)
  return all[0]!
}
const ops = async (table: string) =>
  (await db.outbox.toArray()).filter((o) => o.table === table).map((o) => `${o.op} ${o.rowId}`)

describe('row mapping', () => {
  const idea: GiftIdea = {
    id: 'i1',
    text: 'Lego',
    notes: 'negozio in centro',
    personIds: ['p1'],
    occasions: ['Natale'],
    bought: true,
    given: false,
    createdAt: 1,
    updatedAt: 2,
  }

  it('round-trips an idea', () => {
    const row = giftIdeasTable.toRow(idea)
    expect(row).toEqual({
      id: 'i1',
      text: 'Lego',
      notes: 'negozio in centro',
      person_ids: ['p1'],
      occasions: ['Natale'],
      bought: true,
      given: false,
      created_at: 1,
      updated_at: 2,
    })
    expect(giftIdeasTable.fromRow(row)).toEqual(idea)
  })

  it('nulls from the server never reach the multi-entry index; bigint strings become numbers', () => {
    const row = {
      ...giftIdeasTable.toRow(idea),
      person_ids: null,
      occasions: null,
      notes: null,
      created_at: '1',
      updated_at: '2',
    } as unknown as Parameters<typeof giftIdeasTable.fromRow>[0]
    expect(giftIdeasTable.fromRow(row)).toMatchObject({
      personIds: [],
      occasions: [],
      notes: '',
      createdAt: 1,
      updatedAt: 2,
    })
  })

  it('round-trips a person', () => {
    const person = { id: 'p1', name: 'Anna', createdAt: 1, updatedAt: 2 }
    expect(giftPeopleTable.fromRow(giftPeopleTable.toRow(person))).toEqual(person)
  })
})

describe('normalize', () => {
  it('occasions: one canonical spelling, capped', () => {
    expect(normalizeOccasion('  natale ')).toBe('Natale')
    expect(normalizeOccasion('NATALE')).toBe('Natale')
    expect(normalizeOccasion('festa   della MAMMA')).toBe('Festa della mamma')
    expect(normalizeOccasion('  ')).toBeNull()
    expect(normalizeOccasion('x'.repeat(MAX_OCCASION_LENGTH))).not.toBeNull()
    expect(normalizeOccasion('x'.repeat(MAX_OCCASION_LENGTH + 1))).toBeNull()
  })

  it('person names keep case, collapse whitespace, capped', () => {
    expect(normalizePersonName('  Anna   Maria ')).toBe('Anna Maria')
    expect(normalizePersonName('')).toBeNull()
    expect(normalizePersonName('x'.repeat(MAX_NAME_LENGTH + 1))).toBeNull()
  })
})

describe('giftIdeasSync mutations', () => {
  it('adds an idea and queues it; blank text is ignored', async () => {
    await addGiftIdea('   ')
    expect(await db.giftIdeas.count()).toBe(0)
    await addGiftIdea('  Lego  ')
    const idea = await only()
    expect(idea).toMatchObject({ text: 'Lego', notes: '', personIds: [], occasions: [], bought: false, given: false })
    expect(await ops('gift_ideas')).toEqual([`upsert ${idea.id}`])
  })

  it('bought and given: giving marks it bought, taking it back keeps it bought', async () => {
    await addGiftIdea('Lego')
    await toggleBought(await only())
    expect(await only()).toMatchObject({ bought: true, given: false })
    await toggleBought(await only())
    expect(await only()).toMatchObject({ bought: false })
    await toggleGiven(await only())
    expect(await only()).toMatchObject({ bought: true, given: true })
    await toggleGiven(await only())
    expect(await only()).toMatchObject({ bought: true, given: false })
  })

  it('edits merge into the stored row, never a stale copy', async () => {
    await addGiftIdea('Lego')
    const stale = await only()
    await updateGiftNotes(stale, 'link al negozio')
    await toggleBought(stale)
    await updateGiftText(stale, 'Lego Technic')
    await updateGiftText(stale, '   ') // blank: ignored
    expect(await only()).toMatchObject({ text: 'Lego Technic', notes: 'link al negozio', bought: true })
  })

  it('occasions: normalized, no duplicates, capped; remove', async () => {
    await addGiftIdea('Lego')
    await addOccasion(await only(), 'natale')
    await addOccasion(await only(), 'NATALE')
    await addOccasion(await only(), '')
    expect((await only()).occasions).toEqual(['Natale'])
    for (let i = 0; i < MAX_OCCASIONS + 2; i++) await addOccasion(await only(), `occasione ${i}`)
    expect((await only()).occasions).toHaveLength(MAX_OCCASIONS)
    await removeOccasion(await only(), 'Natale')
    expect((await only()).occasions).not.toContain('Natale')
  })

  it('people: case-insensitive unique names; an idea holds them deduplicated and capped', async () => {
    const anna = await addGiftPerson(' Anna ')
    expect(anna).toMatchObject({ ok: true, person: { name: 'Anna' } })
    expect(await addGiftPerson('anna')).toEqual({ ok: false, reason: 'duplicate' })
    expect(await addGiftPerson('  ')).toEqual({ ok: false, reason: 'empty' })
    if (!anna.ok) throw new Error('unreachable')
    expect(await ops('gift_people')).toEqual([`upsert ${anna.person.id}`])

    await addGiftIdea('Lego')
    await setGiftPeople(await only(), [anna.person.id, anna.person.id])
    expect((await only()).personIds).toEqual([anna.person.id])
    expect(await db.giftIdeas.where('personIds').equals(anna.person.id).count()).toBe(1)
    const many = Array.from({ length: MAX_PEOPLE_PER_IDEA + 3 }, (_, i) => `p${i}`)
    await setGiftPeople(await only(), many)
    expect((await only()).personIds).toHaveLength(MAX_PEOPLE_PER_IDEA)
  })

  it('delete queues a tombstone; restore brings the same row back newer', async () => {
    await addGiftIdea('Lego')
    const idea = await only()
    await deleteGiftIdea(idea.id)
    expect(await db.giftIdeas.count()).toBe(0)
    await restoreGiftIdea(idea)
    const back = await only()
    expect(back.id).toBe(idea.id)
    expect(back.updatedAt).toBeGreaterThanOrEqual(idea.updatedAt)
    expect(await ops('gift_ideas')).toContain(`delete ${idea.id}`)
  })

  it('renames a person: unique, trimmed, stored row edited', async () => {
    const anna = await addGiftPerson('Anna')
    const marco = await addGiftPerson('Marco')
    if (!anna.ok || !marco.ok) throw new Error('unreachable')
    expect(await renameGiftPerson(anna.person.id, ' marco ')).toEqual({ ok: false, reason: 'duplicate' })
    expect(await renameGiftPerson(anna.person.id, '  ')).toEqual({ ok: false, reason: 'empty' })
    expect(await renameGiftPerson(anna.person.id, '  Anna   Maria ')).toEqual({ ok: true })
    expect((await db.giftPeople.get(anna.person.id))?.name).toBe('Anna Maria')
    // Same name in another case is allowed for the person itself.
    expect(await renameGiftPerson(anna.person.id, 'ANNA MARIA')).toEqual({ ok: true })
  })

  it('deleting a person removes their id from every idea in one go; undo restores both', async () => {
    const anna = await addGiftPerson('Anna')
    const marco = await addGiftPerson('Marco')
    if (!anna.ok || !marco.ok) throw new Error('unreachable')
    const a = anna.person.id
    const m = marco.person.id
    await addGiftIdea('Lego')
    await addGiftIdea('Libro')
    await addGiftIdea('Sciarpa')
    const [lego, libro] = await Promise.all(
      ['Lego', 'Libro'].map(async (t) => (await db.giftIdeas.toArray()).find((i) => i.text === t)!),
    )
    await setGiftPeople(lego!, [a, m])
    await setGiftPeople(libro!, [a])
    await db.outbox.clear()

    const snapshot = await deleteGiftPerson(a)
    expect(snapshot?.person.id).toBe(a)
    expect(snapshot?.ideas.map((i) => i.text).sort()).toEqual(['Lego', 'Libro'])
    expect(await db.giftPeople.get(a)).toBeUndefined()
    const ideas = await db.giftIdeas.toArray()
    expect(ideas.every((i) => !(i.personIds ?? []).includes(a))).toBe(true)
    expect(ideas.find((i) => i.text === 'Lego')?.personIds).toEqual([m])
    expect(ideas.find((i) => i.text === 'Libro')?.personIds).toEqual([])
    const queued = await ops('gift_ideas')
    expect(queued).toHaveLength(2)
    expect(await ops('gift_people')).toEqual([`delete ${a}`])
    expect(await deleteGiftPerson(a)).toBeNull()

    await restoreGiftPerson(snapshot!)
    expect((await db.giftPeople.get(a))?.name).toBe('Anna')
    expect((await db.giftIdeas.toArray()).find((i) => i.text === 'Lego')?.personIds).toEqual([a, m])
  })
})
