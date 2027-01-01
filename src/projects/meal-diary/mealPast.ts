import { addDays } from '../../lib/dates'
import type { CucinaRecipe, MealEntry, MealKind } from '../../lib/db'
import { normalize, sameText } from '../../lib/fuzzy'
import { recipeMacros } from '../cucina/recipeFoods'
import { recipesInMeal } from '../cucina/recipes'
import type { Nutrition } from './nutrition'

// Numbers without AI (RV5, owner 2026-12-27): a line written exactly as before takes that entry's numbers by itself;
// similar lines, the usual ones and "1 porzione di X" are only offered, to tap. Anything else stays blank. All marked ≈.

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
  const like = entries.filter((e) => words.every((w) => keyOf(e.text).includes(w)) && !sameText(e.text, text))
  return ranked(like)
    .slice(0, max)
    .map((l) => l.text)
}

const keyOf = (text: string) => normalize(text).replace(/\s+/g, ' ').trim()

/** The lines once each, in the newest wording: the most repeated first, then the newest. */
function ranked(entries: readonly MealEntry[]): { text: string; times: number; day: string }[] {
  const lines = new Map<string, { text: string; times: number; day: string }>()
  for (const e of entries) {
    const key = keyOf(e.text)
    const seen = lines.get(key)
    if (!seen) lines.set(key, { text: e.text, times: 1, day: e.day })
    else {
      seen.times++
      if (e.day > seen.day) Object.assign(seen, { text: e.text, day: e.day })
    }
  }
  return [...lines.values()].sort((a, b) => b.times - a.times || b.day.localeCompare(a.day))
}

/** One portion of each recipe named in the text, for those with calories. */
export function recipePortions(text: string, recipes: readonly CucinaRecipe[]) {
  return recipesInMeal(text, recipes).flatMap((r) => {
    const numbers = portionNumbers(r)
    return numbers ? [{ id: r.id, name: r.name, numbers }] : []
  })
}

/** One portion of a recipe as an estimate; null without calories. */
export function portionNumbers(recipe: CucinaRecipe): Nutrition | null {
  const m = recipeMacros(recipe)
  return m && m.kcal > 0 ? asEstimate({ ...m, grams: null }) : null
}

/** How far back "I soliti" looks: what he eats now, not last summer. */
const USUAL_DAYS = 60

/** The lines written most often for this meal lately, at least twice, without the ones already in `day`. */
export function usualLines(meal: MealKind, day: string, entries: readonly MealEntry[], max = 3): string[] {
  const from = addDays(day, -USUAL_DAYS)
  const own = entries.filter((e) => e.meal === meal && e.day >= from && e.day <= day)
  return ranked(own)
    .filter((l) => l.times > 1 && !own.some((e) => e.day === day && sameText(e.text, l.text)))
    .slice(0, max)
    .map((l) => l.text)
}
