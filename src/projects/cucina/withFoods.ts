import type { CucinaRecipe } from '../../lib/db'
import { FOODS, searchFoods, type Food } from './foods'
import { normalize } from './normalize'
import { foodsInLine } from './recipeFoods'
import { lines } from './recipes'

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

/** The recipes that use at least one picked food: most used first, then the fewest missing. */
export function matchRecipes(picked: readonly Food[], recipes: readonly CucinaRecipe[]): RecipeMatch[] {
  return recipes
    .map((recipe) => {
      const used = new Set<Food>()
      const missing = new Set<string>()
      for (const line of lines(recipe.ingredients)) {
        const foods = foodsInLine(line)
        const have = foods.filter((f) => picked.includes(f))
        have.forEach((f) => used.add(f))
        if (foods.length === 0) {
          if (!/\bacqua\b/i.test(line)) missing.add(line)
          continue
        }
        // "burro o olio": one of them is enough.
        const either = / o /i.test(line)
        if (either && foods.some((f) => have.includes(f) || STAPLES.has(f.id))) continue
        const lacking = foods.filter((f) => !have.includes(f) && !STAPLES.has(f.id)).map((f) => f.name)
        if (either) missing.add(lacking.join(' o '))
        else lacking.forEach((name) => missing.add(name))
      }
      return { recipe, used: [...used], missing: [...missing] }
    })
    .filter((m) => m.used.length > 0)
    .sort(
      (a, b) =>
        b.used.length - a.used.length ||
        a.missing.length - b.missing.length ||
        a.recipe.name.localeCompare(b.recipe.name, 'it'),
    )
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
