import { db, type CourseId, type CucinaRecipe, type RecipeCook, type RecipeVersion } from './db'
import { inMenu } from './cucinaMenu'
import { createCloudSync, type TableSync } from './cloudSync'

// Local-first sync for the Cucina recipes and "Il Menu" (CU14), on the generic
// engine in cloudSync.ts. OWNER ONLY, like the glossary notes
// (cucinaNotesSync.ts): signed out it works on this device, a signed-in guest
// never sees the page's content.
//
// The rules of the Menu live here, in the mutations:
//   - eight places, one per course, at most one dish each;
//   - only a dish the owner has made (`cooked`) can enter;
//   - a dish that leaves keeps its dates (menuFrom, menuTo).

// Caps: MUST match supabase/migrations/20261224120000_cucina_recipes.sql.
export const MAX_RECIPE_NAME = 120
export const MAX_INGREDIENTS = 4000
export const MAX_STEPS = 8000
export const MAX_RECIPE_NOTE = 2000
export const MAX_SOURCE = 200
export const MAX_SERVINGS = 50
const MAX_COOKS = 400
export const MAX_VERSIONS = 20
export const MAX_WHY = 200

interface CucinaRecipeRow {
  id: string
  name: string
  course: CourseId
  ingredients: string
  steps: string
  note: string
  source: string
  cooked: boolean
  maybe: boolean
  difficulty: number | null
  servings: number
  kcal: number | null
  protein_g: number | null
  carbs_g: number | null
  fat_g: number | null
  cooks: RecipeCook[]
  versions: RecipeVersion[]
  menu_from: number | null
  menu_to: number | null
  created_at: number
  updated_at: number
}

const ms = (v: number | null) => (v === null ? null : Number(v))

export const cucinaRecipesTable: TableSync<CucinaRecipe, CucinaRecipeRow> = {
  remote: 'cucina_recipes',
  table: () => db.cucinaRecipes,
  columns:
    'id, name, course, ingredients, steps, note, source, cooked, maybe, difficulty, servings, kcal, protein_g, carbs_g, fat_g, cooks, versions, menu_from, menu_to, created_at, updated_at',
  realtime: true,
  updatedAt: (r) => r.updatedAt,
  toRow: (r) => ({
    id: r.id,
    name: r.name,
    course: r.course,
    ingredients: r.ingredients,
    steps: r.steps,
    note: r.note,
    source: r.source,
    cooked: r.cooked,
    maybe: r.maybe,
    difficulty: r.difficulty,
    servings: r.servings,
    kcal: r.kcal,
    protein_g: r.proteinG,
    carbs_g: r.carbsG,
    fat_g: r.fatG,
    cooks: r.cooks,
    versions: r.versions ?? [],
    menu_from: r.menuFrom,
    menu_to: r.menuTo,
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    name: r.name,
    course: r.course,
    ingredients: r.ingredients,
    steps: r.steps,
    note: r.note,
    source: r.source,
    cooked: r.cooked,
    maybe: r.maybe,
    difficulty: r.difficulty,
    servings: r.servings,
    kcal: r.kcal,
    proteinG: r.protein_g,
    carbsG: r.carbs_g,
    fatG: r.fat_g,
    cooks: r.cooks ?? [],
    versions: r.versions ?? [],
    menuFrom: ms(r.menu_from),
    menuTo: ms(r.menu_to),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({ projectId: 'cucina', tables: [cucinaRecipesTable] })

// --- Local mutations (used by the UI; safe with or without sync) -----------

export async function addRecipe(rawName: string, course: CourseId): Promise<string | null> {
  const name = rawName.trim().slice(0, MAX_RECIPE_NAME)
  if (!name) return null
  const now = Date.now()
  const id = crypto.randomUUID()
  await engine.upsert('cucina_recipes', {
    id,
    name,
    course,
    ingredients: '',
    steps: '',
    note: '',
    source: '',
    cooked: false,
    maybe: false,
    difficulty: null,
    servings: 2,
    kcal: null,
    proteinG: null,
    carbsG: null,
    fatG: null,
    cooks: [],
    versions: [],
    menuFrom: null,
    menuTo: null,
    createdAt: now,
    updatedAt: now,
  })
  return id
}

/** Edit the row as stored right now, not the caller's copy. */
async function patchRecipe(id: string, change: (r: CucinaRecipe) => Partial<CucinaRecipe> | null): Promise<void> {
  await db.transaction('rw', db.cucinaRecipes, db.outbox, async () => {
    const current = await db.cucinaRecipes.get(id)
    const patch = current && change(current)
    if (!current || !patch) return
    await engine.upsert('cucina_recipes', { ...current, ...patch, updatedAt: Date.now() })
  })
}

export type RecipeForm = Pick<
  CucinaRecipe,
  | 'name'
  | 'course'
  | 'ingredients'
  | 'steps'
  | 'note'
  | 'source'
  | 'difficulty'
  | 'servings'
  | 'kcal'
  | 'proteinG'
  | 'carbsG'
  | 'fatG'
>

const whole = (n: number | null, min: number, max: number) =>
  n === null || !Number.isFinite(n) ? null : Math.min(max, Math.max(min, Math.round(n)))

type RecipeText = Pick<CucinaRecipe, 'ingredients' | 'steps' | 'note'>

/** The versions after an edit: the text being replaced joins them, unless nothing changed or it was empty. */
function versionsAfter(r: CucinaRecipe, next: RecipeText, why: string): RecipeVersion[] {
  const before = r.versions ?? []
  const same = r.ingredients === next.ingredients && r.steps === next.steps && r.note === next.note
  if (same || !(r.ingredients + r.steps + r.note).trim()) return before
  const old: RecipeVersion = {
    id: crypto.randomUUID(),
    savedAt: Date.now(),
    why: why.trim().slice(0, MAX_WHY),
    ingredients: r.ingredients,
    steps: r.steps,
    note: r.note,
  }
  return [...before, old].slice(-MAX_VERSIONS)
}

/** Bring back an earlier version; the text it replaces becomes a version too, so nothing is lost. */
export async function restoreVersion(id: string, versionId: string): Promise<void> {
  await patchRecipe(id, (r) => {
    const v = r.versions?.find((x) => x.id === versionId)
    if (!v) return null
    const text = { ingredients: v.ingredients, steps: v.steps, note: v.note }
    return { ...text, versions: versionsAfter(r, text, 'prima di un ripristino') }
  })
}

/** Save the form. A dish moved to another course leaves the place it had. */
export async function saveRecipe(id: string, form: RecipeForm, why = ''): Promise<void> {
  const text = {
    ingredients: form.ingredients.slice(0, MAX_INGREDIENTS),
    steps: form.steps.slice(0, MAX_STEPS),
    note: form.note.slice(0, MAX_RECIPE_NOTE),
  }
  await patchRecipe(id, (r) => ({
    name: form.name.trim().slice(0, MAX_RECIPE_NAME) || r.name,
    course: form.course,
    ...text,
    versions: versionsAfter(r, text, why),
    source: form.source.trim().slice(0, MAX_SOURCE),
    difficulty: whole(form.difficulty, 1, 5),
    servings: whole(form.servings, 1, MAX_SERVINGS) ?? r.servings,
    kcal: whole(form.kcal, 0, 20000),
    proteinG: whole(form.proteinG, 0, 5000),
    carbsG: whole(form.carbsG, 0, 5000),
    fatG: whole(form.fatG, 0, 5000),
    ...(form.course !== r.course && inMenu(r) ? { menuTo: Date.now() } : {}),
  }))
}

/** "L'ho fatto io". A dish un-marked while in the Menu leaves it. */
export async function setCooked(id: string, cooked: boolean): Promise<void> {
  await patchRecipe(id, (r) => ({ cooked, ...(!cooked && inMenu(r) ? { menuTo: Date.now() } : {}) }))
}

/** Made it again: a day and a vote (1-5). It also marks the dish as made by the owner. */
export async function addCook(id: string, day: string, vote: number): Promise<void> {
  const cook: RecipeCook = { id: crypto.randomUUID(), day, vote: whole(vote, 1, 5) ?? 3 }
  await patchRecipe(id, (r) => (r.cooks.length < MAX_COOKS ? { cooks: [...r.cooks, cook], cooked: true } : null))
}

export async function removeCook(id: string, cookId: string): Promise<void> {
  await patchRecipe(id, (r) => ({ cooks: r.cooks.filter((c) => c.id !== cookId) }))
}

export async function setMaybe(id: string, maybe: boolean): Promise<void> {
  await patchRecipe(id, () => ({ maybe }))
}

/** Put a dish in its course's place; whatever was there leaves, with its dates. False when it was never cooked. */
export async function putInMenu(id: string): Promise<boolean> {
  return db.transaction('rw', db.cucinaRecipes, db.outbox, async () => {
    const dish = await db.cucinaRecipes.get(id)
    if (!dish?.cooked) return false
    if (inMenu(dish)) return true
    const now = Date.now()
    const before = await db.cucinaRecipes.where('course').equals(dish.course).filter(inMenu).toArray()
    for (const r of before) await engine.upsert('cucina_recipes', { ...r, menuTo: now, updatedAt: now })
    await engine.upsert('cucina_recipes', { ...dish, menuFrom: now, menuTo: null, maybe: false, updatedAt: now })
    return true
  })
}

export async function takeOffMenu(id: string): Promise<void> {
  await patchRecipe(id, (r) => (inMenu(r) ? { menuTo: Date.now() } : null))
}

export async function deleteRecipe(id: string): Promise<void> {
  await engine.remove('cucina_recipes', id)
}

/** The sync engine instance (listed in engines.ts). */
export const sync = engine
