import { describe, expect, it } from 'vitest'
import type { CucinaRecipe } from '../../lib/db'
import { foodById } from './foods'
import { dishIdeas, goesWithAll, matchRecipes, suggestFoods } from './withFoods'

const foods = (...ids: string[]) => ids.map((id) => foodById(id)!)
const recipe = (name: string, ingredients: string) => ({ id: name, name, ingredients }) as CucinaRecipe

describe('suggestFoods', () => {
  const ids = (q: string, ...picked: string[]) => suggestFoods(q, foods(...picked)).map((f) => f.id)
  it('puts the names first, knows the recipe words, skips the picked ones', () => {
    expect(ids('uov')[0]).toBe('uova')
    expect(ids('pomodorini')).toContain('pomodori')
    expect(ids('uova', 'uova')).not.toContain('uova')
    expect(ids(' ')).toEqual([])
  })
})

describe('matchRecipes', () => {
  const match = (picked: string[], ...recipes: CucinaRecipe[]) =>
    matchRecipes(foods(...picked), recipes).map((m) => [m.recipe.name, m.used.map((f) => f.id), m.missing])

  it('ranks by what it uses, then by what is missing', () => {
    expect(
      match(
        ['uova', 'patate'],
        recipe('Solo uova', '3 uova\n1 zucca'),
        recipe('Tortilla e zucca', '4 uova\n3 patate\n200 g di zucca'),
        recipe('Tortilla', '4 uova\n3 patate\nolio, sale e pepe\n1 bicchiere di acqua'),
        recipe('Riso', '200 g di riso'),
      ),
    ).toEqual([
      ['Tortilla', ['uova', 'patate'], []],
      ['Tortilla e zucca', ['uova', 'patate'], [foodById('zucca')!.name]],
      ['Solo uova', ['uova'], [foodById('zucca')!.name]],
    ])
  })
  it('keeps unknown lines whole, and either side of "o" is enough', () => {
    expect(match(['uova'], recipe('X', '2 uova\n1 cosa strana'))[0]![2]).toEqual(['1 cosa strana'])
    expect(match(['uova', 'burro'], recipe('X', '2 uova\n20 g di burro o zucchero'))[0]![2]).toEqual([])
    expect(match(['uova'], recipe('X', '2 uova\n20 g di burro o olio'))[0]![2]).toEqual([])
    expect(match(['uova'], recipe('X', '2 uova\n20 g di burro o zucchero'))[0]![2]).toHaveLength(1)
  })
})

describe('matchRecipes with the pantry', () => {
  const tortilla = recipe('Tortilla', '4 uova\n3 patate\n2 cucchiai di salsa barbecue')
  const zucca = recipe('Uova e zucca', '2 uova\n1 zucca')
  it('never misses what is at home, but ranks on the picked foods', () => {
    const home = { foods: foods('patate'), others: ['Salsa barbecue'] }
    expect(matchRecipes(foods('uova'), [zucca, tortilla], home).map((m) => [m.recipe.name, m.missing])).toEqual([
      ['Tortilla', []],
      ['Uova e zucca', [foodById('zucca')!.name]],
    ])
  })
  it('with nothing picked starts from the pantry, the fewest missing first', () => {
    const home = { foods: foods('uova', 'zucca'), others: [] }
    expect(matchRecipes([], [tortilla, zucca], home).map((m) => m.recipe.name)).toEqual(['Uova e zucca', 'Tortilla'])
    expect(matchRecipes([], [tortilla])).toEqual([])
  })
})

describe('goesWithAll', () => {
  it('works both ways and narrows with every food', () => {
    const spinach = goesWithAll(foods('spinaci'))
    expect(spinach).toEqual(expect.arrayContaining(foods('uova', 'ricotta')))
    expect(goesWithAll(foods('uova'))).toEqual(expect.arrayContaining(foods('spinaci')))
    const both = goesWithAll(foods('spinaci', 'uova'))
    expect(both.every((f) => spinach.includes(f))).toBe(true)
    expect(both).not.toEqual(expect.arrayContaining(foods('uova')))
    expect(goesWithAll([])).toEqual([])
  })
})

describe('dishIdeas', () => {
  it('gives one food its own dishes, more foods only what they share', () => {
    const names = (...ids: string[]) => dishIdeas(foods(...ids)).map((d) => d.name)
    expect(names('spinaci')).toEqual(expect.arrayContaining(foodById('spinaci')!.idee.dishes))
    expect(names('spinaci', 'ricotta')).toContain('Ravioli di ricotta e spinaci')
    expect(dishIdeas(foods('spinaci', 'ricotta')).every((d) => d.used.length === 2)).toBe(true)
    expect(names()).toEqual([])
    expect(names('uova')).not.toContain('Frittata senza uova')
    expect(names('riso', 'zucca').join()).toMatch(/risotto/i)
  })
})
