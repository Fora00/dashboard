import { createCloudSync, type TableSync } from './cloudSync'
import type {
  CourseId,
  CucinaFoodNote,
  CucinaManualCard,
  CucinaRecipe,
  ManualCategory,
  PantryItem,
  PantryStatus,
  RecipeCook,
  RecipeVersion,
} from './db'
import { db } from './db'
import { carryEngineFlags } from './engineFlags'

// Cucina's one sync engine (RV14), on the generic one in cloudSync.ts:
//   cucina_food_notes  star and note per glossary food (cucinaNotesSync.ts)
//   cucina_recipes     recipes and "Il Menu"           (cucinaRecipesSync.ts)
//   cucina_pantry      what is in the house            (cucinaPantrySync.ts)
//   cucina_manual      the owner's how-to cards, CU21  (cucinaManualSync.ts)
// The writes live in those files. OWNER ONLY: is_owner() on every table.

interface CucinaFoodNoteRow {
  id: string
  favourite: boolean
  note: string
  updated_at: number
}

export const cucinaFoodNotesTable: TableSync<CucinaFoodNote, CucinaFoodNoteRow> = {
  remote: 'cucina_food_notes',
  table: () => db.cucinaFoodNotes,
  columns: 'id, favourite, note, updated_at',
  realtime: true,
  updatedAt: (n) => n.updatedAt,
  toRow: (n) => ({
    id: n.id,
    favourite: Boolean(n.favourite),
    note: n.note ?? '',
    updated_at: n.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    favourite: Boolean(r.favourite),
    note: r.note ?? '',
    updatedAt: Number(r.updated_at),
  }),
}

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

interface PantryRow {
  id: string
  name: string
  status: PantryStatus
  expires: string | null
  updated_at: number
}

export const cucinaPantryTable: TableSync<PantryItem, PantryRow> = {
  remote: 'cucina_pantry',
  table: () => db.cucinaPantry,
  columns: 'id, name, status, expires, updated_at',
  realtime: true,
  updatedAt: (p) => p.updatedAt,
  toRow: (p) => ({ id: p.id, name: p.name, status: p.status, expires: p.expires, updated_at: p.updatedAt }),
  fromRow: (r) => ({
    id: r.id,
    name: r.name,
    status: r.status,
    expires: r.expires,
    updatedAt: Number(r.updated_at),
  }),
}

interface ManualRow {
  id: string
  title: string
  category: ManualCategory
  body: string
  food_id: string | null
  created_at: number
  updated_at: number
}

export const cucinaManualTable: TableSync<CucinaManualCard, ManualRow> = {
  remote: 'cucina_manual',
  table: () => db.cucinaManual,
  columns: 'id, title, category, body, food_id, created_at, updated_at',
  realtime: true,
  updatedAt: (c) => c.updatedAt,
  toRow: (c) => ({
    id: c.id,
    title: c.title,
    category: c.category,
    body: c.body,
    food_id: c.foodId,
    created_at: c.createdAt,
    updated_at: c.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    body: r.body,
    foodId: r.food_id,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

// Until RV14 recipes and pantry had an engine each: what those remembered on this device (a pending
// union, a hold on an emptied cloud) passes to this one, named after its first table.
carryEngineFlags('cucina', ['cucina_recipes', 'cucina_pantry'], 'cucina_food_notes')

/** Cucina's sync engine (listed in engines.ts). */
export const sync = createCloudSync({
  projectId: 'cucina',
  tables: [cucinaFoodNotesTable, cucinaRecipesTable, cucinaPantryTable, cucinaManualTable],
})
