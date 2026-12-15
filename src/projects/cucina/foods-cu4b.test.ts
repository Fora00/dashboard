import { describe, expect, it } from 'vitest'
import { FOODS, foodById, type FoodCategory } from './foods'
import { LESSONS } from './techniques'

const REQUIRED: Record<string, FoodCategory> = {
  uova: 'uova-latticini',
  latte: 'uova-latticini',
  burro: 'uova-latticini',
  mozzarella: 'formaggi',
  'parmigiano-reggiano': 'formaggi',
  basilico: 'erbe-spezie',
  menta: 'erbe-spezie',
  prezzemolo: 'erbe-spezie',
  rosmarino: 'erbe-spezie',
  aceto: 'dispensa',
  'olio-extravergine': 'dispensa',
  sale: 'dispensa',
  zucchero: 'dispensa',
  'vino-bianco': 'dispensa',
  'vino-rosso': 'dispensa',
}

const CATS: FoodCategory[] = ['uova-latticini', 'formaggi', 'erbe-spezie', 'dispensa']
// Energy from alcohol (wine, 7 kcal/g) and acetic acid (vinegars) is not in 4/4/9.
const NOT_BY_MACROS = /^(vino-|aceto)/

describe('CU4 part B: glossary categories', () => {
  it('has the ids that the lessons link to, in the right category', () => {
    for (const [id, cat] of Object.entries(REQUIRED)) expect(foodById(id)?.category, id).toBe(cat)
  })
  it('has the expected number of entries', () => {
    const n = (c: FoodCategory) => FOODS.filter((f) => f.category === c).length
    expect(n('uova-latticini')).toBeGreaterThanOrEqual(8)
    expect(n('formaggi')).toBeGreaterThanOrEqual(20)
    expect(n('erbe-spezie')).toBeGreaterThanOrEqual(20)
    expect(n('dispensa')).toBeGreaterThanOrEqual(20)
  })
  it('marks the Trentino cheeses', () => {
    for (const id of [
      'trentingrana',
      'puzzone-di-moena',
      'vezzena',
      'spressa-delle-giudicarie',
      'casolet',
      'asiago',
      'fontal',
    ]) {
      expect(foodById(id)?.description, id).toMatch(/Trentin/)
    }
  })
  it('gives every entry nutrition with kcal consistent with the macros', () => {
    for (const f of FOODS.filter((x) => CATS.includes(x.category))) {
      const n = f.nutrition
      expect(n, f.id).toBeDefined()
      if (!n) continue
      expect(n.portion, f.id).toBeTruthy()
      if (NOT_BY_MACROS.test(f.id)) continue
      const calc = 4 * n.protein + 4 * n.carbs + 9 * n.fat + 2 * n.fiber
      expect(Math.abs(n.kcal - calc), `${f.id}: ${n.kcal} vs ${calc}`).toBeLessThanOrEqual(Math.max(2, calc * 0.2))
    }
  })
  it('puts the dairy allergen on every cheese and egg dish, and links only existing lessons', () => {
    for (const f of FOODS.filter((x) => x.category === 'formaggi')) expect(f.allergens, f.id).toContain('latte')
    expect(foodById('uova')?.allergens).toContain('uova')
    expect(foodById('vino-bianco')?.allergens).toContain('solfiti')
    for (const f of FOODS.filter((x) => CATS.includes(x.category)))
      for (const l of f.lessons ?? [])
        expect(
          LESSONS.some((x) => x.id === l),
          `${f.id} -> ${l}`,
        ).toBe(true)
  })
})
