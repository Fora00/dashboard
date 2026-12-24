import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import { inMenu } from './cucinaMenu'
import type { CourseId } from './db'
import {
  addCook,
  addRecipe,
  cucinaRecipesTable,
  MAX_RECIPE_NAME,
  putInMenu,
  removeCook,
  saveRecipe,
  setCooked,
  takeOffMenu,
} from './cucinaRecipesSync'

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

async function dish(name: string, course: CourseId, cooked = true): Promise<string> {
  const id = (await addRecipe(name, course))!
  if (cooked) await setCooked(id, true)
  return id
}
const get = async (id: string) => (await db.cucinaRecipes.get(id))!

describe('recipes', () => {
  it('round-trips a row', async () => {
    const r = await get(await dish('Torta', 'dolce'))
    expect(cucinaRecipesTable.fromRow(cucinaRecipesTable.toRow(r))).toEqual(r)
  })
  it('refuses an empty name and caps a long one', async () => {
    expect(await addRecipe('  ', 'dolce')).toBeNull()
    expect((await get(await dish('x'.repeat(500), 'dolce'))).name).toHaveLength(MAX_RECIPE_NAME)
  })
})

describe('the Menu', () => {
  it('takes only a dish the owner has made', async () => {
    const id = await dish('Torta', 'dolce', false)
    expect(await putInMenu(id)).toBe(false)
    expect(inMenu(await get(id))).toBe(false)
    await setCooked(id, true)
    expect(await putInMenu(id)).toBe(true)
    expect(inMenu(await get(id))).toBe(true)
  })
  it('holds one dish per course: the old one leaves with its dates, other courses stay', async () => {
    const [a, b, soup] = [await dish('Torta', 'dolce'), await dish('Budino', 'dolce'), await dish('Minestra', 'zuppa')]
    await putInMenu(a)
    await putInMenu(soup)
    await putInMenu(b)
    const old = await get(a)
    expect(inMenu(old)).toBe(false)
    expect(old.menuFrom).not.toBeNull()
    expect(old.menuTo).not.toBeNull()
    expect(inMenu(await get(b))).toBe(true)
    expect(inMenu(await get(soup))).toBe(true)
  })
  it('a dish leaves when removed, un-marked as made, or moved to another course', async () => {
    const id = await dish('Torta', 'dolce')
    await putInMenu(id)
    await takeOffMenu(id)
    expect(inMenu(await get(id))).toBe(false)
    await putInMenu(id)
    await setCooked(id, false)
    expect(inMenu(await get(id))).toBe(false)
    await setCooked(id, true)
    await putInMenu(id)
    await saveRecipe(id, { ...(await get(id)), course: 'antipasto' })
    expect(inMenu(await get(id))).toBe(false)
  })
})

describe('votes and numbers', () => {
  it('keeps a vote per time it was made, and marks the dish as made', async () => {
    const id = await dish('Torta', 'dolce', false)
    await addCook(id, '2026-12-24', 4)
    await addCook(id, '2026-12-25', 9)
    const r = await get(id)
    expect(r.cooked).toBe(true)
    expect(r.cooks.map((c) => c.vote)).toEqual([4, 5])
    await removeCook(id, r.cooks[0]!.id)
    expect((await get(id)).cooks.map((c) => c.day)).toEqual(['2026-12-25'])
  })
  it('keeps the numbers inside what the server accepts', async () => {
    const id = await dish('Torta', 'dolce')
    await saveRecipe(id, { ...(await get(id)), difficulty: 9, servings: 0, kcal: 312.6, fatG: Number.NaN })
    expect(await get(id)).toMatchObject({ difficulty: 5, servings: 1, kcal: 313, fatG: null })
  })
})
