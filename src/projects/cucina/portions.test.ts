import { describe, expect, it } from 'vitest'
import type { CucinaRecipe } from '../../lib/db'
import { recipeText, scaleLine } from './portions'

const double = (l: string) => scaleLine(l, 2).text

describe('scaleLine', () => {
  it.each([
    ['250 g di mascarpone', '500 g di mascarpone'],
    ['4 uova', '8 uova'],
    ['2-3 uova', '4-6 uova'],
    ['1,5 l di brodo', '3 l di brodo'],
    ['1.500 g di patate', '3000 g di patate'],
    ['1 1/2 limoni', '3 limoni'],
    ['1½ limoni', '3 limoni'],
    ['½ cipolla', '1 cipolla'],
    ['mezza cipolla', '1 cipolla'],
    ['un uovo', '2 uovo'],
    ['farina 00 200 g', 'farina 00 400 g'],
    ['farina 200g', 'farina 400g'],
    ['uova 4', 'uova 8'],
    ['2 scatolette da 80 g', '4 scatolette da 80 g'],
    ['4 biscotti, 32 g', '8 biscotti, 64 g'],
    ['Panna 35% 200 ml', 'Panna 35% 400 ml'],
  ])('%s', (line, expected) => expect(double(line)).toBe(expected))

  it.each(['sale q.b.', 'un pizzico di sale', 'farina 00', 'farina tipo 1', '1 cucchiaio e mezzo di olio'])(
    'leaves "%s" as it is, and says so',
    (line) => expect(scaleLine(line, 2)).toEqual({ text: line, scaled: false }),
  )
  it('goes down too, with an Italian comma', () => {
    expect(scaleLine('3 uova', 0.5).text).toBe('1,5 uova')
    expect(scaleLine('250 g di riso', 1 / 3).text).toBe('83 g di riso')
    expect(scaleLine('3 uova', 1)).toEqual({ text: '3 uova', scaled: true })
  })
})

describe('recipeText', () => {
  const recipe = {
    name: 'Frittata',
    servings: 2,
    ingredients: '- 4 uova\nsale',
    steps: 'Sbatti\nCuoci in 10 g di burro',
    note: 'nota privata',
    source: 'fonte privata',
  } as CucinaRecipe
  it('sends ingredients for the portions shown and the steps, nothing private', () => {
    expect(recipeText(recipe, 4)).toBe(
      'Frittata (4 porzioni)\n\nIngredienti\n- 8 uova\n- sale\n\nPreparazione (dosi per 2 porzioni)\n1. Sbatti\n2. Cuoci in 10 g di burro',
    )
    expect(recipeText(recipe, 2)).not.toContain('dosi per')
  })
})
