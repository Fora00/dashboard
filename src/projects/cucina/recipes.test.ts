import { describe, expect, it } from 'vitest'
import type { CucinaRecipe } from '../../lib/db'
import {
  foodsInLine,
  gramsInLine,
  recipeDiet,
  recipeMacros,
  recipeMonths,
  recipesWithFood,
  suitsDiet,
} from './recipeFoods'
import { averageVote, COURSES, lines, menuPlaces, dishVariants, recipesInMeal, splitNote, variantFor } from './recipes'

const recipe = (name: string, over: Partial<CucinaRecipe> = {}): CucinaRecipe => ({
  id: name,
  name,
  course: 'dolce',
  ingredients: '',
  steps: '',
  note: '',
  source: '',
  cooked: true,
  maybe: false,
  difficulty: null,
  servings: 2,
  kcal: null,
  proteinG: null,
  carbsG: null,
  fatG: null,
  cooks: [],
  menuFrom: null,
  menuTo: null,
  createdAt: 1,
  updatedAt: 1,
  ...over,
})

describe('menuPlaces', () => {
  it('always has the eight places, and the latest dish wins a clash', () => {
    const places = menuPlaces([
      recipe('A', { menuFrom: 1 }),
      recipe('B', { menuFrom: 2 }),
      recipe('C', { maybe: true }),
    ])
    expect(places.map((p) => p.course.id)).toEqual(COURSES.map((c) => c.id))
    const dolce = places.find((p) => p.course.id === 'dolce')!
    expect(dolce.dish?.name).toBe('B')
    expect(dolce.maybe).toEqual([])
    expect(places.filter((p) => p.dish)).toHaveLength(1)
  })
  it('shows a maybe only while the place is empty', () => {
    const dolce = menuPlaces([recipe('C', { maybe: true })]).find((p) => p.course.id === 'dolce')!
    expect(dolce.dish).toBeNull()
    expect(dolce.maybe.map((r) => r.name)).toEqual(['C'])
  })
})

describe('lines', () => {
  it('drops blanks and list marks, keeps quantities', () => {
    expect(lines('- 2 uova\n\n• sale\n1. mescola\n500 g di farina')).toEqual([
      '2 uova',
      'sale',
      'mescola',
      '500 g di farina',
    ])
  })
})

describe('foodsInLine', () => {
  const ids = (l: string) => foodsInLine(l).map((f) => f.id)
  it.each([
    ['2 uova fresche', ['uova']],
    ['1 uovo', ['uova']],
    ["2 spicchi d'aglio", ['aglio']],
    ['succo di limone', ['limoni']],
    ['Caffè della moka', ['caffe']],
    ['250 g di mascarpone', ['mascarpone']],
    ['savoiardi', ['savoiardi']],
    ['1 foglio di alga nori', ['nori']],
    ['cacao', ['cacao-amaro']],
    ['olio, sale e pepe', ['olio-extravergine', 'sale', 'pepe']],
    ['salsa di soia', ['salsa-di-soia']],
    ['100 g di farina di segale', ['farina-di-segale']],
    ['4 pesche', ['pesche']],
    ['1 pesca', ['pesche']],
    ['300 g di pesce', []],
    ['pesci misti', []],
    ['2 trance di pesce spada', ['pesce-spada']],
    ['1 patata', ['patate']],
    ['800 ml di acqua calda', []],
    ['250 g di riso per sushi', ['riso']],
    ['2 pere', ['pere']],
    ['1 finocchio', ['finocchi']],
    ['4 cucchiai di pesto', ['pesto']],
    ['200 g di biscotti secchi', ['biscotti-secchi']],
  ])('%s', (line, want) => expect(ids(line)).toEqual(want))
})

describe('links both ways', () => {
  const all = [
    recipe('Torta di mele', { ingredients: '3 mele\n200 g di farina' }),
    recipe('Torta', { ingredients: '3 uova' }),
    recipe('Tiramisù'),
  ]
  it('finds the recipes that use a food', () => {
    expect(recipesWithFood('mele', all).map((r) => r.name)).toEqual(['Torta di mele'])
    expect(recipesWithFood('riso', all)).toEqual([])
  })
  it('finds the dish named in a meal, the longest name first', () => {
    const names = (t: string) => recipesInMeal(t, all).map((r) => r.name)
    expect(names('una fetta di torta di mele')).toEqual(['Torta di mele'])
    expect(names('TIRAMISU della nonna e caffè')).toEqual(['Tiramisù'])
    expect(names('pasta al pesto')).toEqual([])
  })
})

describe('macros', () => {
  const grams = (l: string) => gramsInLine(l, foodsInLine(l)[0]!)
  it.each([
    ['250 g di mascarpone', 250],
    ['1,5 kg di patate', 1500],
    ['½ kg di farina', 500],
    ['200 ml di latte', 200],
    ['2 cucchiai di olio', 20],
    ['1 cucchiaio e mezzo di zucchero', 15],
    ['1 cucchiaino di sale', 5],
    ['2 spicchi di aglio', 10],
    ['24 savoiardi', 192],
    ['3 uova', 165],
    ['1 limone', 40],
    ['mascarpone 250 g', 250],
    ['olio q.b.', null],
    ['1/2 kg di farina', 500],
    ['1 1/2 kg di patate', 1500],
    ['1½ kg di patate', 1500],
    ['¼ l di latte', 250],
    ['1/2 cipolla', 50],
    ['1.500 g di patate', 1500],
    ['1.500 kg di patate', 1500],
    ['2 scatolette di tonno da 80 g', 160],
    ['1 confezione di mascarpone da 250 g', 250],
  ])('%s', (line, want) => expect(grams(line)).toBe(want))

  it('sums the ingredients per portion and says what it could not count', () => {
    const m = recipeMacros(recipe('X', { servings: 2, ingredients: '200 g di riso\nsale\nolio q.b.\n1 cosa strana' }))
    const riso = foodsInLine('riso')[0]!.nutrition!
    expect(m).toMatchObject({ kcal: riso.kcal, proteinG: Math.round(riso.protein), source: 'ingredienti' })
    expect(m!.missing).toEqual(['olio q.b.', '1 cosa strana'])
  })
  it('lets typed numbers win, and has nothing to say with no ingredients', () => {
    expect(recipeMacros(recipe('X', { kcal: 400, ingredients: '200 g di riso' }))).toMatchObject({ kcal: 400 })
    expect(recipeMacros(recipe('X'))).toBeNull()
  })
  it('averages the votes', () => {
    expect(averageVote(recipe('X'))).toBeNull()
    const cooks = [4, 5].map((vote) => ({ id: String(vote), day: '2026-12-24', vote }))
    expect(averageVote(recipe('X', { cooks }))).toBe(4.5)
  })
})

describe('season', () => {
  const months = (ingredients: string) => recipeMonths({ ingredients })
  it('is the months that suit all the fresh produce', () => {
    const [asparagi, fragole] = [months('300 g di asparagi')!, months('200 g di fragole')!]
    expect(asparagi).toEqual(expect.arrayContaining([4, 5]))
    expect(months('300 g di asparagi\n200 g di fragole')).toEqual(asparagi.filter((m) => fragole.includes(m)))
  })
  it('ignores what keeps all year and preserved tomatoes', () => {
    expect(months('1 cipolla\n2 spicchi di aglio\n400 g di passata di pomodoro\n180 g di pasta')).toBeNull()
  })
  it('is empty when no month suits them all', () => {
    expect(months('300 g di asparagi\n600 g di zucca')).toEqual([])
  })
  it('reads the variants out of the note', () => {
    const { text, variants } = splitNote('Buona fredda.\nEstate: pesche e rucola\ninverno : arance')
    expect(text).toBe('Buona fredda.')
    expect(variants.map((v) => [v.season.name, v.text])).toEqual([
      ['Estate', 'pesche e rucola'],
      ['Inverno', 'arance'],
    ])
    expect(splitNote('In estate: mai').variants).toEqual([])
    expect(splitNote('Fresca.\ncucina: Giapponese')).toEqual({ text: 'Fresca.', variants: [], cuisine: 'Giapponese' })
    expect(splitNote('Fresca.').cuisine).toBeNull()
  })
})

describe('dish variants', () => {
  const dish = (name: string) => ({ id: name, name }) as CucinaRecipe
  const all = ['Tiramisù all’arancia', 'Tiramisù', 'Pasta e ceci', 'Tiramisù alle pesche', 'Pasta al pesto'].map(dish)
  const [arancia, plain, ceci, pesche] = all as [CucinaRecipe, CucinaRecipe, CucinaRecipe, CucinaRecipe]
  it('links the versions of a dish by name, the plain one first', () => {
    expect(dishVariants(plain, all)).toEqual([pesche, arancia].sort((a, b) => a.name.localeCompare(b.name)))
    expect(dishVariants(pesche, all)).toEqual([plain, arancia])
    expect(dishVariants(ceci, all)).toEqual([])
  })
  it('finds the version a seasonal line talks about', () => {
    expect(variantFor('arance', plain, dishVariants(plain, all))).toBe(arancia)
    expect(variantFor('fragole', plain, dishVariants(plain, all))).toBeNull()
  })
})

describe('diet', () => {
  const diet = (ingredients: string) => recipeDiet({ ingredients })
  it('comes from the ingredients, the strictest wins', () => {
    expect(diet('200 g di zucca\n1 litro di acqua\nsale')).toEqual({ id: 'vegano', check: [] })
    expect(diet('200 g di zucca\n2 cucchiaini di miele')?.id).toBe('vegetariano')
    expect(diet('16 savoiardi')?.id).toBe('vegetariano')
    expect(diet('160 g di tonno in scatola\n2 uova')?.id).toBe('pesce')
    expect(diet('60 g di speck\n300 g di salmone')?.id).toBe('carnivoro')
    expect(diet('')).toBeNull()
  })
  it('says what it cannot vouch for', () => {
    expect(diet('600 g di zucca\n500 ml di brodo\n3 cucchiai di ketchup')).toEqual({
      id: 'vegano',
      check: ['500 ml di brodo', '3 cucchiai di ketchup'],
    })
  })
  it('a vegan dish suits a vegetarian, not the other way round', () => {
    expect(suitsDiet({ id: 'vegano', check: [] }, 'vegetariano')).toBe(true)
    expect(suitsDiet({ id: 'vegetariano', check: [] }, 'vegano')).toBe(false)
  })
})
