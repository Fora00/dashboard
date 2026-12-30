import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import { addManualCard, deleteManualCard, saveManualCard, type ManualForm } from './cucinaManualSync'
import { cucinaManualTable } from './cucinaSync'

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const form: ManualForm = {
  title: 'Finocchi, pulizia',
  category: 'pulizia',
  body: 'Taglia i gambi.',
  foodId: 'finocchi',
}

describe('manual cards', () => {
  it('round-trips a card and refuses one without a title', async () => {
    const id = (await addManualCard(form))!
    const card = (await db.cucinaManual.get(id))!
    expect(cucinaManualTable.fromRow(cucinaManualTable.toRow(card))).toEqual(card)
    expect(await addManualCard({ ...form, title: '  ' })).toBeNull()
    expect(await db.cucinaManual.count()).toBe(1)
  })

  it('an edit writes only what changed, on the row as it is now', async () => {
    const id = (await addManualCard(form))!
    await db.cucinaManual.update(id, { body: 'Arrivato da un altro dispositivo.' })
    await saveManualCard(id, form, { ...form, category: 'altro' })
    expect(await db.cucinaManual.get(id)).toMatchObject({
      category: 'altro',
      body: 'Arrivato da un altro dispositivo.',
    })
    const queued = await db.outbox.count()
    await saveManualCard(id, form, form)
    await saveManualCard(id, form, { ...form, title: '' })
    expect(await db.outbox.count()).toBe(queued)
  })

  it('deletes', async () => {
    const id = (await addManualCard(form))!
    await deleteManualCard(id)
    expect(await db.cucinaManual.count()).toBe(0)
  })
})
