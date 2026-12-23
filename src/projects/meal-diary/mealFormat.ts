import type { MealEntry } from '../../lib/db'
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
