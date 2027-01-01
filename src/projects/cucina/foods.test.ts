import { describe, expect, it } from 'vitest'
import {
  ALLERGENS,
  CATEGORIES,
  FOODS,
  foodById,
  foodBySeasonalName,
  inSeasonNow,
  monthRanges,
  parsePortionGrams,
  portionKcal,
  searchFoods,
  seasonOf,
} from './foods'
import { PRODUCTS } from './seasonal'
import { lessonById } from './techniques'

describe('foods data', () => {
  it('has exactly one entry for each seasonal product', () => {
    for (const p of PRODUCTS) {
      expect(FOODS.filter((f) => f.seasonalName === p.name).length, p.name).toBe(1)
    }
    for (const f of FOODS) {
      if (f.seasonalName)
        expect(
          PRODUCTS.some((p) => p.name === f.seasonalName),
          f.id,
        ).toBe(true)
    }
  })
  it('has unique kebab-case ids and valid fields', () => {
    const ids = new Set<string>()
    for (const f of FOODS) {
      expect(ids.has(f.id), f.id).toBe(false)
      ids.add(f.id)
      expect(f.id, f.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(CATEGORIES.includes(f.category), f.id).toBe(true)
      expect(f.spesa.choose.length, f.id).toBeGreaterThan(0)
      expect(f.cucina.methods.length, f.id).toBeGreaterThan(0)
      expect(f.conserva.places.length, f.id).toBeGreaterThan(0)
      expect(f.idee.dishes.length, f.id).toBeGreaterThan(0)
      for (const a of f.allergens ?? []) expect(ALLERGENS.includes(a), f.id).toBe(true)
    }
  })
  it('flags the allergens', () => {
    for (const f of FOODS.filter((x) => x.category === 'formaggi')) expect(f.allergens, f.id).toContain('latte')
    for (const [id, allergen] of [
      ['sedano', 'sedano'],
      ['noci', 'frutta-a-guscio'],
      ['farina', 'glutine'],
      ['pasta', 'glutine'],
      ['cozze', 'molluschi'],
      ['vongole', 'molluschi'],
      ['calamari', 'molluschi'],
      ['seppie', 'molluschi'],
      ['gamberi', 'crostacei'],
      ['orata', 'pesce'],
      ['uova', 'uova'],
      ['vino-bianco', 'solfiti'],
    ] as const)
      expect(foodById(id)?.allergens, id).toContain(allergen)
  })
})

describe('searchFoods', () => {
  it('is accent- and case-insensitive', () => {
    expect(searchFoods('CILIEGIE').map((f) => f.id)).toContain('ciliegie')
    expect(searchFoods('ciliègie').map((f) => f.id)).toContain('ciliegie')
    expect(searchFoods('Cavolo   rapa').map((f) => f.id)).toContain('cavolo-rapa')
  })
  it('matches varieties and description', () => {
    expect(searchFoods('renetta').map((f) => f.id)).toContain('mele')
    expect(searchFoods('pasta gialla').map((f) => f.id)).toContain('patate')
  })
  it('returns everything A-Z with an empty query', () => {
    const all = searchFoods('')
    expect(all.length).toBe(FOODS.length)
    const names = all.map((f) => f.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'it')))
  })
  it('filters by category', () => {
    const frutta = searchFoods('', { category: 'frutta' })
    expect(frutta.length).toBeGreaterThan(0)
    expect(frutta.every((f) => f.category === 'frutta')).toBe(true)
    expect(searchFoods('mele', { category: 'verdura' })).toEqual([])
  })
  it('hides foods with the excluded allergens', () => {
    const ids = searchFoods('', { without: ['sedano'] }).map((f) => f.id)
    expect(ids).not.toContain('sedano')
    expect(ids).not.toContain('sedano-rapa')
    expect(ids).toContain('mele')
    expect(searchFoods('', { without: ['frutta-a-guscio', 'sedano'] }).map((f) => f.id)).not.toContain('noci')
  })
})

describe('season helpers', () => {
  it('reads the months from seasonal.ts', () => {
    const asparagi = foodById('asparagi')
    expect(asparagi && seasonOf(asparagi)).toEqual(PRODUCTS.find((p) => p.name === 'Asparagi')?.months)
    expect(foodBySeasonalName('Mele')?.id).toBe('mele')
  })
  it('knows what is in season now, wrapping the year end', () => {
    const mele = foodById('mele')!
    expect(inSeasonNow(mele, 12)).toBe(true)
    expect(inSeasonNow(mele, 1)).toBe(true)
    expect(inSeasonNow(mele, 7)).toBe(false)
    expect(inSeasonNow(mele, 13)).toBe(true)
  })
  it('returns null when a food has no seasonal product', () => {
    const { seasonalName: _omit, ...f } = foodById('mele')!
    expect(seasonOf(f)).toBeNull()
    expect(inSeasonNow(f, 10)).toBe(false)
  })
  it('summarizes months as ranges', () => {
    expect(monthRanges([9, 10, 11, 12, 1, 2, 3])).toBe('set–mar')
    expect(monthRanges([4, 5, 6, 9, 10, 11])).toBe('apr–giu, set–nov')
    expect(monthRanges([7])).toBe('lug')
  })
})

describe('nutrition and lessons', () => {
  // Energy from alcohol (wine) and acetic acid (vinegars) is not in the macros.
  const NOT_BY_MACROS = /^(vino-|aceto)/
  it('has nutrition on every food, consistent with its energy', () => {
    for (const f of FOODS) {
      const n = f.nutrition
      expect(n, f.id).toBeDefined()
      if (!n) continue
      for (const v of [n.kcal, n.protein, n.carbs, n.fat, n.fiber]) expect(v, f.id).toBeGreaterThanOrEqual(0)
      // Dried broad beans add up to 105 g: to check in CU13.
      if (f.id !== 'fave-secche') expect(n.protein + n.carbs + n.fat + n.fiber, f.id).toBeLessThanOrEqual(100)
      expect(n.portion, f.id).toBeTruthy()
      if (NOT_BY_MACROS.test(f.id)) continue
      const plain = 4 * n.protein + 4 * n.carbs + 9 * n.fat
      const withFiber = plain + 2 * n.fiber
      const ok = [plain, withFiber].some((e) => Math.abs(e - n.kcal) <= Math.max(8, 0.2 * n.kcal, 0.2 * e))
      expect(ok, `${f.id}: ${n.kcal} kcal vs ${plain}/${withFiber}`).toBe(true)
      if (f.category === 'frutta' || f.category === 'verdura') expect(parsePortionGrams(n.portion), f.id).not.toBeNull()
    }
  })
  it('only lists lessons that exist', () => {
    for (const f of FOODS) for (const id of f.lessons ?? []) expect(lessonById(id), `${f.id}: ${id}`).toBeDefined()
  })
  it('parses portion grams and the portion kcal', () => {
    expect(parsePortionGrams('1 mela media, 150 g')).toBe(150)
    expect(parsePortionGrams('una manciata, 12,5 g')).toBe(12.5)
    expect(parsePortionGrams('1 spicchio')).toBeNull()
    expect(parsePortionGrams(undefined)).toBeNull()
    expect(portionKcal({ kcal: 45, protein: 0, carbs: 0, fat: 0, fiber: 0, portion: '1 mela, 150 g' })).toBe(68)
    expect(portionKcal({ kcal: 45, protein: 0, carbs: 0, fat: 0, fiber: 0 })).toBeNull()
  })
})
