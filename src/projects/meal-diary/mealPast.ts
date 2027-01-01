import type { CucinaRecipe, MealEntry } from '../../lib/db'
import { normalize, sameText } from '../../lib/fuzzy'
import { recipeMacros } from '../cucina/recipeFoods'
import { recipesInMeal } from '../cucina/recipes'
import type { Nutrition } from './nutrition'

// Numbers without AI (RV5, owner 2026-12-27): a line written exactly as before takes that entry's numbers by itself;
// similar lines and "1 porzione di X" are only offered, to tap. Anything else stays blank. All marked ≈.

type Values = Pick<Nutrition, 'grams' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG'>
const asEstimate = ({ grams, kcal, proteinG, carbsG, fatG }: Values): Nutrition => ({
  grams,
  kcal,
  proteinG,
  carbsG,
  fatG,
  estimated: true,
})

/** The numbers of the newest entry with the same words and calories; null when there is none. */
export function pastNumbers(text: string, entries: readonly MealEntry[]): Nutrition | null {
  if (!text.trim()) return null
  let found: MealEntry | null = null
  for (const e of entries) {
    if (e.kcal === null || !sameText(e.text, text)) continue
    if (!found || e.day > found.day || (e.day === found.day && e.createdAt > found.createdAt)) found = e
  }
  return found && asEstimate(found)
}

/** Past lines holding every word typed so far, the most repeated first, then the newest; never the line itself. */
export function similarLines(text: string, entries: readonly MealEntry[], max = 3): string[] {
  const words = normalize(text).split(/\s+/).filter(Boolean)
  if (words.join('').length < 3) return []
  const lines = new Map<string, { text: string; times: number; day: string }>()
  for (const e of entries) {
    const key = normalize(e.text).replace(/\s+/g, ' ').trim()
    if (!words.every((w) => key.includes(w)) || sameText(e.text, text)) continue
    const seen = lines.get(key)
    if (!seen) lines.set(key, { text: e.text, times: 1, day: e.day })
    else {
      seen.times++
      if (e.day > seen.day) Object.assign(seen, { text: e.text, day: e.day })
    }
  }
  return [...lines.values()]
    .sort((a, b) => b.times - a.times || b.day.localeCompare(a.day))
    .slice(0, max)
    .map((l) => l.text)
}

/** One portion of each recipe named in the text, for those with calories. */
export function recipePortions(text: string, recipes: readonly CucinaRecipe[]) {
  return recipesInMeal(text, recipes).flatMap((r) => {
    const m = recipeMacros(r)
    return m && m.kcal > 0 ? [{ id: r.id, name: r.name, numbers: asEstimate({ ...m, grams: null }) }] : []
  })
}
