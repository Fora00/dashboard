import type { CucinaRecipe } from '../../lib/db'
import { FOODS, searchFoods, type Food } from './foods'
import { normalize } from './normalize'
import { foodsInLine } from './recipeFoods'
import { findAll, lines, words } from './recipes'

// "Ho questi ingredienti, cosa ci faccio" (CU15): pure logic over the glossary and the recipes.

/** Always in the kitchen: never "missing" from a recipe (water has no glossary entry). */
const STAPLES = new Set(['sale', 'pepe', 'olio-extravergine'])

/** Foods for what is being typed: names first, then the glossary's own search (varieties, descriptions). */
export function suggestFoods(query: string, picked: readonly Food[], max = 8): Food[] {
  const q = normalize(query)
  if (!q) return []
  const found = searchFoods(query)
  const starts = found.filter((f) => normalize(f.name).startsWith(q))
  const named = found.filter((f) => normalize(f.name).includes(q))
  return [...new Set([...starts, ...foodsInLine(query), ...named, ...found])]
    .filter((f) => !picked.includes(f))
    .slice(0, max)
}

export interface RecipeMatch {
  recipe: CucinaRecipe
  /** Picked foods the recipe uses. */
  used: Food[]
  /** What is still to get: food names, or the whole line when the glossary does not know it. */
  missing: string[]
}

/** What is in the pantry (not finished): glossary foods, and the names of the rest. */
export interface AtHome {
  foods: readonly Food[]
  others: readonly string[]
}
const NOTHING: AtHome = { foods: [], others: [] }

/** One thing to get for a recipe. */
export interface Missing {
  /** The food's name, "Burro o Olio", or the whole line when the glossary does not know it. */
  name: string
  /** What could be bought: more than one only for "burro o olio"; empty for an unknown line. */
  foods: Food[]
}

/** What the recipe needs and `home` does not have (salt, pepper, oil and water count as there). */
export function missingFor(recipe: Pick<CucinaRecipe, 'ingredients'>, home: AtHome): Missing[] {
  const there = new Set(home.foods)
  const others = home.others.map((name) => ({ run: words(name), value: name }))
  const missing = new Map<string, Missing>()
  const need = (name: string, foods: Food[]) => {
    if (!missing.has(name)) missing.set(name, { name, foods })
  }
  for (const line of lines(recipe.ingredients)) {
    if (findAll(line, others).length > 0) continue
    const foods = foodsInLine(line)
    if (foods.length === 0) {
      if (!/\bacqua\b/i.test(line)) need(line, [])
      continue
    }
    const lacking = foods.filter((f) => !there.has(f) && !STAPLES.has(f.id))
    // "burro o olio": one of them is enough.
    if (!/ o /i.test(line)) lacking.forEach((f) => need(f.name, [f]))
    else if (lacking.length === foods.length) need(lacking.map((f) => f.name).join(' o '), lacking)
  }
  return [...missing.values()]
}

/** "1 bustina di vanillina" -> "vanillina": the name to buy, from a line the glossary does not know. */
export function nameToBuy(line: string): string {
  const name = line
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\bq\.?\s?b\.?/gi, ' ')
    .replace(/^\s*(?:[\d.,/½¼¾-]+|un[oa]?\b|mezz[oa]\b)\s*/i, '')
    .replace(
      /^(?:kg|gr?|grammi|etti|etto|ml|cl|dl|l|litr[oi]|cucchiain[oi]|cucchia[io]|bustin[ae]|pizzic(?:o|hi)|manciat[ae]|fett[ae]|mazzett[oi]|vasett[oi]|barattol[oi]|confezion[ei])\b\s*/i,
      '',
    )
    .replace(/^(?:di\s+|d['’]\s*)/i, '')
    .replace(/\s+/g, ' ')
    .trim()
  return name || line
}

/**
 * The recipes that use at least one picked food: most used first, then the fewest missing.
 * What is in the pantry is never missing. With nothing picked, the recipes that use the
 * pantry: the fewest missing first.
 */
export function matchRecipes(
  picked: readonly Food[],
  recipes: readonly CucinaRecipe[],
  home: AtHome = NOTHING,
): RecipeMatch[] {
  const wanted = new Set(picked.length > 0 ? picked : home.foods)
  const there = { foods: [...picked, ...home.foods], others: home.others }
  const byMissing = (a: RecipeMatch, b: RecipeMatch) => a.missing.length - b.missing.length
  const byUsed = (a: RecipeMatch, b: RecipeMatch) => b.used.length - a.used.length
  const [first, second] = picked.length > 0 ? [byUsed, byMissing] : [byMissing, byUsed]
  return recipes
    .map((recipe) => {
      const used = new Set<Food>()
      for (const line of lines(recipe.ingredients))
        foodsInLine(line)
          .filter((f) => wanted.has(f))
          .forEach((f) => used.add(f))
      return { recipe, used: [...used], missing: missingFor(recipe, there).map((m) => m.name) }
    })
    .filter((m) => m.used.length > 0)
    .sort((a, b) => first(a, b) || second(a, b) || a.recipe.name.localeCompare(b.recipe.name, 'it'))
}

/** Each food's partners: a pairing written on either of the two entries counts for both. */
function buildPartners(): Map<Food, Set<Food>> {
  const partners = new Map<Food, Set<Food>>(FOODS.map((f) => [f, new Set<Food>()]))
  for (const food of FOODS)
    for (const other of food.idee.pairsWith.flatMap(foodsInLine)) {
      if (other === food) continue
      partners.get(food)!.add(other)
      partners.get(other)!.add(food)
    }
  return partners
}
let partnersCache: Map<Food, Set<Food>> | undefined

/** The foods that go well with every picked one, A-Z. */
export function goesWithAll(picked: readonly Food[]): Food[] {
  if (picked.length === 0) return []
  const partners = (partnersCache ??= buildPartners())
  return FOODS.filter((f) => !picked.includes(f) && picked.every((p) => partners.get(p)!.has(f))).sort((a, b) =>
    a.name.localeCompare(b.name, 'it'),
  )
}

/** The foods a dish name tells: a risotto is rice, and "senza uova" has no eggs. */
const foodsInDish = (name: string) => foodsInLine(name.replace(/\bsenza\b.*/i, '').replace(/\brisotto\b/i, 'riso'))

export interface DishIdea {
  name: string
  /** Picked foods the dish uses, by its name or because their entry lists it. */
  used: Food[]
}

/** Dish ideas from the entries: with one food its own, with more only the dishes that use at least two of them. */
export function dishIdeas(picked: readonly Food[]): DishIdea[] {
  const least = Math.min(2, picked.length)
  if (least === 0) return []
  const dishes = new Map<string, { name: string; foods: Set<Food> }>()
  for (const food of FOODS)
    for (const name of food.idee.dishes) {
      const key = normalize(name)
      const dish = dishes.get(key) ?? { name, foods: new Set(foodsInDish(name)) }
      dish.foods.add(food)
      dishes.set(key, dish)
    }
  return [...dishes.values()]
    .map(({ name, foods }) => ({ name, used: picked.filter((p) => foods.has(p)) }))
    .filter((d) => d.used.length >= least)
    .sort((a, b) => b.used.length - a.used.length || a.name.localeCompare(b.name, 'it'))
}
