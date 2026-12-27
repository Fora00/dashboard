import type { MealEntry, MealKind } from '../../lib/db'
import { parseAmount, type Nutrition, type NutritionForm } from './nutrition'

export function toNutrition(f: NutritionForm): Nutrition {
  return {
    grams: parseAmount(f.grams, 'grams'),
    kcal: parseAmount(f.kcal, 'kcal'),
    proteinG: parseAmount(f.proteinG, 'proteinG'),
    carbsG: parseAmount(f.carbsG, 'carbsG'),
    fatG: parseAmount(f.fatG, 'fatG'),
    estimated: f.estimated,
  }
}

export function toForm(e: MealEntry): NutritionForm {
  const s = (n: number | null) => (n === null ? '' : String(n))
  return {
    grams: s(e.grams),
    kcal: s(e.kcal),
    proteinG: s(e.proteinG),
    carbsG: s(e.carbsG),
    fatG: s(e.fatG),
    estimated: e.estimated,
  }
}

/** What the edit form holds. */
export interface MealForm {
  text: string
  meal: MealKind
  day: string
  weighed: boolean
  mood: number | null
  nutrition: NutritionForm
}

export const toMealForm = (e: MealEntry): MealForm => ({
  text: e.text,
  meal: e.meal,
  day: e.day,
  weighed: e.weighed === true,
  mood: e.mood ?? null,
  nutrition: toForm(e),
})

/** Only the fields touched since the form was opened, so saving never puts back an old value of the others. */
export function touchedFields(
  before: MealForm,
  after: MealForm,
): Partial<Omit<MealForm, 'nutrition'>> & { nutrition?: Partial<Nutrition> } {
  const typed = toNutrition(after.nutrition)
  const nutrition: Partial<Nutrition> = {}
  for (const key of ['grams', 'kcal', 'proteinG', 'carbsG', 'fatG'] as const) {
    if (after.nutrition[key] === before.nutrition[key]) continue
    nutrition[key] = typed[key]
    // A value typed by hand is no longer an estimate (grams say how much, not what is in it).
    if (key !== 'grams') nutrition.estimated = false
  }
  return {
    ...(after.text !== before.text && { text: after.text }),
    ...(after.meal !== before.meal && { meal: after.meal }),
    ...(after.day !== before.day && { day: after.day }),
    ...(after.weighed !== before.weighed && { weighed: after.weighed }),
    ...(after.mood !== before.mood && { mood: after.mood }),
    ...(Object.keys(nutrition).length > 0 && { nutrition }),
  }
}
