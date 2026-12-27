import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import { toMealForm, touchedFields } from '../projects/meal-diary/mealFormat'
import { addMeal, MAX_TEXT_LENGTH, updateMeal } from './mealDiarySync'

beforeEach(resetDb)
// Let the engine's background flush go quiet before the next resetDb closes the db.
afterEach(() => drain(async () => String(await db.outbox.count())))

describe('meal diary local mutations', () => {
  it('adds a trimmed, capped entry and queues it for the outbox; blank is ignored', async () => {
    expect(await addMeal('2026-10-05', 'lunch', `  ${'x'.repeat(MAX_TEXT_LENGTH + 50)}  `)).toBe(true)
    expect(await addMeal('2026-10-05', 'lunch', '   ')).toBe(false)
    const all = await db.meals.toArray()
    expect(all).toHaveLength(1)
    expect(all[0]?.text).toHaveLength(MAX_TEXT_LENGTH)
    expect(all[0]?.meal).toBe('lunch')
    expect((await db.outbox.toArray()).some((o) => o.table === 'meal_entries' && o.op === 'upsert')).toBe(true)
  })
})

describe('meal diary nutrition', () => {
  it('stores optional nutrition clamped to the server bounds; absent stays null', async () => {
    await addMeal('2026-10-05', 'lunch', 'pasta', {
      nutrition: { grams: 80, kcal: 99_999, proteinG: 10, estimated: true },
    })
    await addMeal('2026-10-05', 'lunch', 'caffè')
    const all = await db.meals.toArray()
    const a = all.find((m) => m.text === 'pasta')
    const b = all.find((m) => m.text === 'caffè')
    expect(a).toMatchObject({ grams: 80, kcal: 10_000, proteinG: 10, carbsG: null, fatG: null, estimated: true })
    expect(b).toMatchObject({ grams: null, kcal: null, proteinG: null, carbsG: null, fatG: null, estimated: false })
  })

  it('an update can clear nutrition and replace it', async () => {
    await addMeal('2026-10-05', 'dinner', 'riso', { nutrition: { kcal: 300, estimated: true } })
    const row = (await db.meals.toArray())[0]!
    await updateMeal(row, { nutrition: { kcal: null, fatG: 7, estimated: false } })
    expect(await db.meals.get(row.id)).toMatchObject({ kcal: null, fatG: 7, estimated: false })
  })
})

describe('meal diary weighed flag', () => {
  it('defaults to by eye, stores weighed when asked, and can be toggled by an update', async () => {
    await addMeal('2026-10-05', 'lunch', 'riso')
    await addMeal('2026-10-05', 'lunch', 'pasta', { weighed: true })
    const all = await db.meals.toArray()
    const riso = all.find((m) => m.text === 'riso')!
    expect(riso.weighed).toBe(false)
    expect(all.find((m) => m.text === 'pasta')?.weighed).toBe(true)
    await new Promise((r) => setTimeout(r, 5))
    await updateMeal(riso, { weighed: true })
    expect((await db.meals.get(riso.id))?.weighed).toBe(true)
    await updateMeal((await db.meals.get(riso.id))!, { text: 'riso basmati' })
    expect((await db.meals.get(riso.id))?.weighed).toBe(true) // an unrelated edit keeps it
  })
})

describe('meal diary mood', () => {
  it('is empty by default, keeps a 1-5 value, ignores anything else and survives unrelated edits', async () => {
    await db.meals.clear()
    await addMeal('2026-10-14', 'snack', 'biscotti')
    await addMeal('2026-10-14', 'lunch', 'pasta', { mood: 4 })
    await addMeal('2026-10-14', 'dinner', 'zuppa', { mood: 9 })
    const all = await db.meals.toArray()
    expect(all.find((m) => m.text === 'biscotti')?.mood).toBeNull()
    expect(all.find((m) => m.text === 'pasta')?.mood).toBe(4)
    expect(all.find((m) => m.text === 'zuppa')?.mood).toBeNull()

    const pasta = all.find((m) => m.text === 'pasta')!
    await updateMeal(pasta, { text: 'pasta al pesto' })
    expect((await db.meals.get(pasta.id))?.mood).toBe(4) // an unrelated edit keeps it
    await updateMeal(pasta, { mood: 2 })
    expect((await db.meals.get(pasta.id))?.mood).toBe(2)
    await updateMeal(pasta, { mood: null })
    expect((await db.meals.get(pasta.id))?.mood).toBeNull() // tapping the face again clears it
  })
})

describe('meal diary edits touch only what changed', () => {
  const estimate = { grams: 80, kcal: 500, proteinG: 20, estimated: true }
  async function saved() {
    await addMeal('2026-10-05', 'lunch', 'pasta', { nutrition: estimate })
    return (await db.meals.toArray())[0]!
  }

  it('keeps what was written while the form was open', async () => {
    await addMeal('2026-10-05', 'lunch', 'pasta')
    const opened = (await db.meals.toArray())[0]!
    await updateMeal(opened, { nutrition: estimate }) // /meal-reconcile
    const before = toMealForm(opened)
    await updateMeal(opened, touchedFields(before, { ...before, meal: 'dinner', day: '2026-10-04' }))
    expect(await db.meals.get(opened.id)).toMatchObject({ ...estimate, meal: 'dinner', day: '2026-10-04' })
  })

  it('a new text clears the old estimate, not a respelling nor typed numbers', async () => {
    const row = await saved()
    await updateMeal(row, { text: ' Pasta ' })
    expect(await db.meals.get(row.id)).toMatchObject({ text: 'Pasta', ...estimate })
    await updateMeal(row, { text: 'insalata', nutrition: { grams: 200 } })
    expect(await db.meals.get(row.id)).toMatchObject({ grams: 200, kcal: null, proteinG: null, estimated: false })
    await updateMeal(row, { nutrition: { kcal: 90, estimated: false } })
    await updateMeal(row, { text: 'insalata mista' })
    expect(await db.meals.get(row.id)).toMatchObject({ kcal: 90, estimated: false })
  })

  it('typing one value keeps the others and is no longer an estimate; nothing touched writes nothing', async () => {
    const row = await saved()
    const before = toMealForm(row)
    expect(touchedFields(before, before)).toEqual({})
    await updateMeal(row, {})
    expect(await db.meals.get(row.id)).toEqual(row)
    const typed = { ...before, nutrition: { ...before.nutrition, kcal: '450' } }
    await updateMeal(row, touchedFields(before, typed))
    expect(await db.meals.get(row.id)).toMatchObject({ kcal: 450, proteinG: 20, grams: 80, estimated: false })
  })

  it('does not bring back an entry deleted meanwhile', async () => {
    const row = await saved()
    await db.meals.delete(row.id)
    await updateMeal(row, { mood: 3 })
    expect(await db.meals.count()).toBe(0)
  })
})
