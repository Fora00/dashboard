import type { CucinaRecipe } from '../../lib/db'
import { FOODS, parsePortionGrams, seasonOf, type Food } from './foods'
import { normalize } from './normalize'
import { byLength, findAll, lines, words } from './recipes'

// --- Ingredients -> glossary -----------------------------------------------

/** How recipes call a food, when it is not the glossary's own name. */
const ALIASES: Record<string, readonly string[]> = {
  'olio-extravergine': ['olio', 'olio evo', 'olio di oliva'],
  'parmigiano-reggiano': ['parmigiano'],
  'concentrato-di-pomodoro': ['concentrato'],
  'passata-di-pomodoro': ['passata'],
  'cacao-amaro': ['cacao'],
  'cioccolato-fondente': ['cioccolato'],
  'dado-da-brodo': ['dado', 'brodo'],
  'lievito-di-birra': ['lievito'],
  pomodori: ['pomodorini'],
  pesto: ['pesto'],
  'crema-di-nocciole': ['nutella'],
  'bevanda-vegetale': ['latte di riso', 'latte di soia', 'latte di avena', 'latte d avena', 'latte di mandorla'],
  banane: ['banana'],
  'pan-bauletto': ['pancarre', 'pane in cassetta'],
  funghi: ['funghi', 'champignon', 'pleurotus'],
  lattuga: ['insalata verde'],
}

const FOOD_PHRASES = FOODS.flatMap((food) =>
  [food.name.replace(/\(.*?\)/g, ''), food.id.replaceAll('-', ' '), ...(ALIASES[food.id] ?? [])].map((name) => ({
    run: words(name),
    value: food,
  })),
).sort(byLength)

/** The glossary foods named in one ingredient line ("2 spicchi d'aglio" -> Aglio). */
// "Una noce di burro" is butter, not a walnut.
export function foodsInLine(line: string): Food[] {
  return findAll(line.replace(/\bnoc[ei] di (?=burro\b)/i, ''), FOOD_PHRASES)
}

/** The recipes that use a food, A-Z. */
export function recipesWithFood(foodId: string, recipes: readonly CucinaRecipe[]): CucinaRecipe[] {
  return recipes
    .filter((r) => lines(r.ingredients).some((l) => foodsInLine(l).some((f) => f.id === foodId)))
    .sort((a, b) => a.name.localeCompare(b.name, 'it'))
}

// --- Macros ------------------------------------------------------------------

const NUMBER = '(\\d+(?:[.,]\\d+)?|mezzo|mezza|un|uno|una)'
const toNumber = (s: string) => (/^mezz/.test(s) ? 0.5 : /^un/.test(s) ? 1 : Number(s.replace(',', '.')))

/** Edible grams of one piece, where the glossary's portion does not say it. */
const PIECE: Record<string, number> = { uova: 55, limoni: 40, cipolle: 100, patate: 150, carote: 80, zucchine: 150 }

const GLYPHS: Record<string, string> = { '½': ' 1/2', '¼': ' 1/4', '¾': ' 3/4' }

/** Plain numbers: "1 1/2" and "1½" -> 1.5, "1.500 g" -> 1500 g (but "1.500 kg" is a kilo and a half). */
const plainNumbers = (line: string) =>
  line
    .replace(/[½¼¾]/g, (c) => GLYPHS[c]!)
    .replace(/(?:(\d+)\s+)?(\d+)\s*\/\s*([1-9]\d*)/g, (_, whole: string | undefined, n: string, d: string) =>
      String(Number(whole ?? 0) + Number(n) / Number(d)),
    )
    .replace(/\b([1-9]\d{0,2})\.(\d{3})(?=\s*(?:g|gr|grammi|ml)\b)/gi, '$1$2')

/** Grams of one ingredient line for a food; ml count as grams. Null when the line has no usable quantity. */
export function gramsInLine(line: string, food: Food): number | null {
  const text = normalize(plainNumbers(line))
  const weight = text.match(new RegExp(`${NUMBER}\\s*(kg|g|gr|grammi|etti|etto|ml|cl|dl|l|litri|litro)\\b`))
  if (weight) {
    const unit = weight[2]!
    const factor = /^(kg|l|litri|litro)$/.test(unit) ? 1000 : /^(ett|dl)/.test(unit) ? 100 : unit === 'cl' ? 10 : 1
    // "2 scatolette da 80 g": the weight is of each one.
    const packs = text.slice(0, weight.index).match(new RegExp(`^${NUMBER}\\s+[^\\d]+\\sda\\s*$`))
    return toNumber(weight[1]!) * factor * (packs ? toNumber(packs[1]!) : 1)
  }
  const spoon = text.match(new RegExp(`${NUMBER}\\s*(cucchiain|cucchiai|spicchi|fogli)`))
  if (spoon) {
    const each = { cucchiain: 5, cucchiai: 10, spicchi: 5, fogli: 3 }[spoon[2]!]!
    return (toNumber(spoon[1]!) + (/ e mezz/.test(text) ? 0.5 : 0)) * each
  }
  // Pieces ("2 uova"): the weight of one comes from the glossary's portion ("4 biscotti, 32 g").
  const count = text.match(new RegExp(`^${NUMBER}\\b`))
  const piece = PIECE[food.id]
  if (count && piece) return toNumber(count[1]!) * piece
  const portion = food.nutrition?.portion
  const portionGrams = parsePortionGrams(portion)
  const pieces =
    portion &&
    normalize(portion).match(
      new RegExp(`^${NUMBER}\\s+(?!cucchia|pizzic|manciat|piatt|fett|cesp|mazzett|bustin|grattug|fogli|g\\b)`),
    )
  if (count && portionGrams !== null && pieces) return (toNumber(count[1]!) * portionGrams) / toNumber(pieces[1]!)
  return null
}

export interface RecipeMacros {
  kcal: number
  proteinG: number
  carbsG: number
  fatG: number
  /** 'mano' = typed by the owner, 'ingredienti' = worked out here. */
  source: 'mano' | 'ingredienti'
  /** Ingredient lines left out of the sum (no quantity, or not in the glossary). */
  missing: string[]
}

/** Water, salt and stock change (almost) nothing. */
const NO_ENERGY = /^(?:[\d.,/½¼¾ ]+\s*(?:g|ml|cl|dl|l|litr[oi])?\s*(?:di\s+)?)?(?:acqua|sale|brodo)\b/

/** Macros of one portion: the typed ones, else the sum of the ingredients. Null only with nothing to count. */
export function recipeMacros(r: CucinaRecipe): RecipeMacros | null {
  const sum = { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  const missing: string[] = []
  let counted = 0
  for (const line of lines(r.ingredients)) {
    if (NO_ENERGY.test(normalize(line))) continue
    const food = foodsInLine(line)[0]
    const grams = food ? gramsInLine(line, food) : null
    if (!food?.nutrition || grams === null) {
      missing.push(line)
      continue
    }
    counted++
    for (const key of ['kcal', 'protein', 'carbs', 'fat'] as const) sum[key] += (food.nutrition[key] * grams) / 100
  }
  const typed = r.kcal !== null || r.proteinG !== null || r.carbsG !== null || r.fatG !== null
  if (!typed && counted === 0) return null
  const each = (n: number) => Math.round(n / r.servings)
  return {
    kcal: r.kcal ?? each(sum.kcal),
    proteinG: r.proteinG ?? each(sum.protein),
    carbsG: r.carbsG ?? each(sum.carbs),
    fatG: r.fatG ?? each(sum.fat),
    source: typed ? 'mano' : 'ingredienti',
    missing: typed ? [] : missing,
  }
}

// --- Season --------------------------------------------------------------------

/** Kept or preserved: in the kitchen all year, so they never decide a recipe's season. */
const ALL_YEAR = new Set(['aglio', 'cipolle', 'patate', 'carote', 'sedano', 'olive', 'noci', 'nocciole'])

/** The months when all the fresh produce of a recipe is in season (seasonal.ts, Trentino).
 *  Null = nothing seasonal in it (good all year); empty = no month suits them all. */
export function recipeMonths(r: Pick<CucinaRecipe, 'ingredients'>): number[] | null {
  const seasons = lines(r.ingredients)
    .flatMap(foodsInLine)
    .filter((f) => !ALL_YEAR.has(f.id))
    .map(seasonOf)
    .filter((m) => m !== null)
  const [first, ...rest] = seasons
  if (!first) return null
  return first.filter((m) => rest.every((s) => s.includes(m)))
}

// --- Diet ----------------------------------------------------------------------

export type DietId = 'vegano' | 'vegetariano' | 'pesce' | 'carnivoro'

export const DIETS: readonly { id: DietId; label: string; emoji: string }[] = [
  { id: 'vegano', label: 'Vegano', emoji: '🌿' },
  { id: 'vegetariano', label: 'Vegetariano', emoji: '🥚' },
  { id: 'pesce', label: 'Pesce', emoji: '🐟' },
  { id: 'carnivoro', label: 'Carnivoro', emoji: '🥩' },
]

const isFish = (f: Food) =>
  f.category === 'pesce' || (f.allergens ?? []).some((a) => a === 'pesce' || a === 'molluschi' || a === 'crostacei')
const isAnimal = (f: Food) =>
  f.category === 'uova-latticini' ||
  f.category === 'formaggi' ||
  f.id === 'miele' ||
  (f.allergens ?? []).some((a) => a === 'latte' || a === 'uova')

export interface Diet {
  id: DietId
  /** What the tag cannot vouch for: unknown ingredients, stock (meat or vegetable?), cheese (animal rennet?). */
  check: string[]
}

/** The diet of a recipe, from its ingredients. Null without ingredients. */
export function recipeDiet(r: Pick<CucinaRecipe, 'ingredients'>): Diet | null {
  const rows = lines(r.ingredients).map((line) => ({ line, foods: foodsInLine(line) }))
  if (rows.length === 0) return null
  const foods = rows.flatMap((row) => row.foods)
  if (foods.some((f) => f.category === 'carne')) return { id: 'carnivoro', check: [] }
  if (foods.some(isFish)) return { id: 'pesce', check: [] }
  const check = rows
    .filter(
      ({ line, foods: found }) =>
        (found.length === 0 && !/\bacqua\b/i.test(line)) ||
        found.some((f) => f.id === 'dado-da-brodo' || f.id === 'pesto' || f.category === 'formaggi'),
    )
    .map(({ line }) => line)
  return { id: foods.some(isAnimal) ? 'vegetariano' : 'vegano', check }
}

/** A vegan recipe is also good for a vegetarian. */
export const suitsDiet = (diet: Diet | null, wanted: DietId): boolean =>
  diet !== null && (diet.id === wanted || (wanted === 'vegetariano' && diet.id === 'vegano'))
