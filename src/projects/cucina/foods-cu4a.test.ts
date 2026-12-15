import { describe, expect, it } from 'vitest'
import { CARNE } from './foods/carne'
import { CEREALI } from './foods/cereali'
import { LEGUMI } from './foods/legumi'
import { PESCE } from './foods/pesce'
import { foodById, type Food, type FoodCategory } from './foods'
import { LESSONS } from './techniques'

const REQUIRED: Record<string, string[]> = {
  cereali: ['farina', 'pasta', 'riso', 'semola', 'pane', 'lievito-di-birra'],
  carne: ['manzo', 'maiale', 'pollo', 'vitello', 'anatra', 'guanciale', 'pancetta'],
  pesce: ['orata', 'branzino', 'calamari', 'seppie', 'cozze', 'vongole'],
}
const GROUPS: [FoodCategory, readonly Food[]][] = [
  ['legumi', LEGUMI],
  ['cereali', CEREALI],
  ['carne', CARNE],
  ['pesce', PESCE],
]

describe('CU4 part A: legumi, cereali, carne, pesce', () => {
  it('has the ids the lessons link to, in the right category', () => {
    for (const [cat, ids] of Object.entries(REQUIRED))
      for (const id of ids) expect(foodById(id)?.category, id).toBe(cat)
  })
  it('has a decent number of entries per category', () => {
    for (const [cat, foods] of GROUPS) {
      expect(foods.length, cat).toBeGreaterThanOrEqual(18)
      for (const f of foods) expect(f.category, f.id).toBe(cat)
    }
  })
  it('gives every entry nutrition whose kcal matches its macros within 20%', () => {
    for (const [, foods] of GROUPS)
      for (const f of foods) {
        const n = f.nutrition
        expect(n, f.id).toBeDefined()
        if (!n) continue
        const est = 4 * n.protein + 4 * n.carbs + 9 * n.fat + 2 * n.fiber
        expect(n.kcal, `${f.id} kcal ${n.kcal} vs ${est}`).toBeGreaterThanOrEqual(est * 0.8)
        expect(n.kcal, `${f.id} kcal ${n.kcal} vs ${est}`).toBeLessThanOrEqual(est * 1.2)
        expect(n.portion, f.id).toBeTruthy()
        expect(n.source, f.id).toBeTruthy()
      }
  })
  it('links only existing lessons and flags the right allergens', () => {
    const ids = new Set(LESSONS.map((l) => l.id))
    for (const [, foods] of GROUPS)
      for (const f of foods) for (const l of f.lessons ?? []) expect(ids.has(l), `${f.id} -> ${l}`).toBe(true)
    expect(foodById('farina')?.allergens).toContain('glutine')
    expect(foodById('pasta')?.allergens).toContain('glutine')
    for (const id of ['cozze', 'vongole', 'calamari', 'seppie'])
      expect(foodById(id)?.allergens, id).toContain('molluschi')
    expect(foodById('gamberi')?.allergens).toContain('crostacei')
    expect(foodById('orata')?.allergens).toContain('pesce')
  })
})
