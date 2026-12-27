import { db, type MealEntry, type MealKind } from './db'
import { createCloudSync, type TableSync } from './cloudSync'
import { normalize } from './fuzzy'
import { NO_NUTRITION, sanitizeNutrition, type Nutrition } from '../projects/meal-diary/nutrition'

// Local-first sync for the Meal Diary (owner-only), built on the generic
// engine in cloudSync.ts. Follows the model in
// docs/NEW_PROJECT.md. Remote access is is_owner() only (see the migration,
// same model as Life): on a guest's device every push is rejected with 42501
// and dead-lettered by the engine, which keeps the local row.

// Length cap for the free text. MUST match the CHECK constraint in
// supabase/migrations/20261005140000_meal_diary.sql and the input's maxLength.
export const MAX_TEXT_LENGTH = 300

/** A mood is a whole number 1-5; anything else (or nothing) means "not entered". */
export function sanitizeMood(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 ? value : null
}

interface MealRow {
  id: string
  day: string
  meal: MealKind
  text: string
  weighed: boolean
  mood: number | null
  grams: number | null
  kcal: number | null
  protein_g: number | null
  carbs_g: number | null
  fat_g: number | null
  estimated: boolean
  created_at: number
  updated_at: number
}

const mealsTable: TableSync<MealEntry, MealRow> = {
  remote: 'meal_entries',
  table: () => db.meals,
  columns:
    'id, day, meal, text, weighed, mood, grams, kcal, protein_g, carbs_g, fat_g, estimated, created_at, updated_at',
  realtime: true,
  updatedAt: (m) => m.updatedAt,
  toRow: (m) => ({
    id: m.id,
    day: m.day,
    meal: m.meal,
    text: m.text,
    // Rows saved before the flag existed have no value: they count as by eye.
    weighed: m.weighed === true,
    mood: sanitizeMood(m.mood),
    grams: m.grams,
    kcal: m.kcal,
    protein_g: m.proteinG,
    carbs_g: m.carbsG,
    fat_g: m.fatG,
    estimated: m.estimated,
    created_at: m.createdAt,
    updated_at: m.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    day: r.day,
    meal: r.meal,
    text: r.text,
    weighed: Boolean(r.weighed),
    mood: sanitizeMood(r.mood),
    grams: r.grams ?? null,
    kcal: r.kcal ?? null,
    proteinG: r.protein_g ?? null,
    carbsG: r.carbs_g ?? null,
    fatG: r.fat_g ?? null,
    estimated: Boolean(r.estimated),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: 'meal-diary',
  tables: [mealsTable],
})

// --- Local mutations (used by the UI; safe with or without sync) -----------

/** Add an entry; blank text is ignored. Returns whether one was added. */
export async function addMeal(
  day: string,
  meal: MealKind,
  text: string,
  options: {
    weighed?: boolean
    mood?: number | null
    nutrition?: Partial<Nutrition>
  } = {},
): Promise<boolean> {
  const trimmed = text.trim().slice(0, MAX_TEXT_LENGTH)
  if (!trimmed) return false
  const now = Date.now()
  await engine.upsert('meal_entries', {
    id: crypto.randomUUID(),
    day,
    meal,
    text: trimmed,
    weighed: options.weighed === true,
    mood: sanitizeMood(options.mood),
    ...(options.nutrition ? sanitizeNutrition(options.nutrition) : NO_NUTRITION),
    createdAt: now,
    updatedAt: now,
  })
  return true
}

/** Same words, whatever the case, accents and spaces: not a different meal. */
const sameText = (a: string, b: string) => normalize(a).replace(/\s+/g, ' ') === normalize(b).replace(/\s+/g, ' ')

/**
 * Change only the given fields, on the row as it is stored now: `/meal-reconcile` or another device may have written
 * since the caller read it. A new text drops an estimate made for the old one, unless a value is typed with it.
 */
export async function updateMeal(
  entry: Pick<MealEntry, 'id'>,
  changes: {
    text?: string
    meal?: MealKind
    day?: string
    weighed?: boolean
    mood?: number | null
    nutrition?: Partial<Nutrition>
  },
): Promise<void> {
  if (Object.values(changes).every((v) => v === undefined)) return
  await db.transaction('rw', db.meals, db.outbox, async () => {
    const current = await db.meals.get(entry.id)
    if (!current) return
    const text = changes.text === undefined ? current.text : changes.text.trim().slice(0, MAX_TEXT_LENGTH)
    if (!text) return
    const { grams, ...values } = changes.nutrition ?? {}
    const typedValues = Object.values(values).some((v) => v !== undefined)
    const stale = current.estimated && !typedValues && !sameText(text, current.text)
    const base = stale ? { ...current, ...NO_NUTRITION } : current
    await engine.upsert('meal_entries', {
      ...current,
      ...sanitizeNutrition({ ...base, ...values, ...(grams === undefined ? {} : { grams }) }),
      text,
      weighed: changes.weighed ?? current.weighed === true,
      mood: sanitizeMood(changes.mood === undefined ? current.mood : changes.mood),
      meal: changes.meal ?? current.meal,
      day: changes.day ?? current.day,
      updatedAt: Date.now(),
    })
  })
}

export async function deleteMeal(id: string): Promise<void> {
  await engine.remove('meal_entries', id)
}

/** Undo of a delete: the same row again, with a fresh updatedAt so it wins last-writer-wins. */
export async function restoreMeal(entry: MealEntry): Promise<void> {
  await engine.upsert('meal_entries', { ...entry, updatedAt: Date.now() })
}

// --- Sync engine ------------------------------------------------------------

/** The engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
