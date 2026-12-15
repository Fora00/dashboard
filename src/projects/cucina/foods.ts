// Food glossary (CU3): typed static data, no Dexie, no network. One file per category
// in ./foods/ (CU4 adds files), concatenated into FOODS below. The season of a food is
// never copied: `seasonalName` points at a product of seasonal.ts, the only source of months.
import { FRUTTA } from './foods/frutta'
import { VERDURA } from './foods/verdura'
import { LEGUMI } from './foods/legumi'
import { CEREALI } from './foods/cereali'
import { CARNE } from './foods/carne'
import { PESCE } from './foods/pesce'
import { UOVA_LATTICINI } from './foods/uova-latticini'
import { FORMAGGI } from './foods/formaggi'
import { ERBE_SPEZIE } from './foods/erbe-spezie'
import { DISPENSA } from './foods/dispensa'
import { MONTH_NAMES, PRODUCTS, wrapMonth } from './seasonal'

export type FoodCategory =
  | 'frutta'
  | 'verdura'
  | 'legumi'
  | 'cereali'
  | 'carne'
  | 'pesce'
  | 'uova-latticini'
  | 'formaggi'
  | 'erbe-spezie'
  | 'dispensa'

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  frutta: 'Frutta',
  verdura: 'Verdura',
  legumi: 'Legumi',
  cereali: 'Cereali e farine',
  carne: 'Carne',
  pesce: 'Pesce',
  'uova-latticini': 'Uova e latticini',
  formaggi: 'Formaggi',
  'erbe-spezie': 'Erbe e spezie',
  dispensa: 'Dispensa',
}

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as FoodCategory[]

/** The 14 allergens of EU regulation 1169/2011. */
export type Allergen =
  | 'glutine'
  | 'crostacei'
  | 'uova'
  | 'pesce'
  | 'arachidi'
  | 'soia'
  | 'latte'
  | 'frutta-a-guscio'
  | 'sedano'
  | 'senape'
  | 'sesamo'
  | 'solfiti'
  | 'lupini'
  | 'molluschi'

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  glutine: 'Glutine',
  crostacei: 'Crostacei',
  uova: 'Uova',
  pesce: 'Pesce',
  arachidi: 'Arachidi',
  soia: 'Soia',
  latte: 'Latte',
  'frutta-a-guscio': 'Frutta a guscio',
  sedano: 'Sedano',
  senape: 'Senape',
  sesamo: 'Sesamo',
  solfiti: 'Solfiti',
  lupini: 'Lupini',
  molluschi: 'Molluschi',
}

export const ALLERGENS = Object.keys(ALLERGEN_LABELS) as Allergen[]

export type StoragePlace = 'frigo' | 'freezer' | 'dispensa' | 'cantina' | 'fuori'

export const STORAGE_LABELS: Record<StoragePlace, string> = {
  frigo: 'Frigo',
  freezer: 'Freezer',
  dispensa: 'Dispensa',
  cantina: 'Cantina o luogo fresco',
  fuori: 'Fuori frigo',
}

export interface Food {
  /** Kebab-case slug, unique, used in the URL. */
  id: string
  name: string
  emoji: string
  category: FoodCategory
  /** One or two sentences. */
  description: string
  /** Exact `name` of a product in seasonal.ts: the season is read from there. */
  seasonalName?: string
  varieties?: { name: string; use: string }[]
  allergens?: Allergen[]
  /** 1 = cheap, 3 = expensive, within its own category. */
  priceBand: 1 | 2 | 3
  spesa: { choose: string[]; check?: string[] }
  cucina: {
    methods: { name: string; time?: string }[]
    dosePerPerson?: string
    rawToCooked?: string
    waste?: string
  }
  conserva: {
    places: { where: StoragePlace; how: string; lasts: string }[]
    /** How to tell it has gone off. */
    spoiled: string
  }
  idee: {
    pairsWith: string[]
    dishes: string[]
    substitutes?: { use: string; ratio?: string }[]
  }
  /** Per 100 g of edible part (CU5), from the CREA tables where the food is there. */
  nutrition?: Nutrition
  /** Ids of Tecniche lessons that use this food (CU6+). */
  lessons?: string[]
}

export interface Nutrition {
  kcal: number
  /** Grams per 100 g. */
  protein: number
  carbs: number
  fat: number
  fiber: number
  /** A typical portion, e.g. "1 mela media, 150 g". */
  portion?: string
  /** Where the numbers come from, e.g. "CREA" or "CREA (cotto)". */
  source?: string
}

export const FOODS: readonly Food[] = [
  ...FRUTTA,
  ...VERDURA,
  ...LEGUMI,
  ...CEREALI,
  ...CARNE,
  ...PESCE,
  ...UOVA_LATTICINI,
  ...FORMAGGI,
  ...ERBE_SPEZIE,
  ...DISPENSA,
]

/** Lowercase, accents and punctuation stripped, for matching. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export interface SearchOptions {
  category?: FoodCategory | undefined
  /** Hide the foods carrying any of these allergens. */
  without?: readonly Allergen[]
}

/** Matches name, varieties and description, accent- and case-insensitive; A-Z by name. */
export function searchFoods(query: string, opts: SearchOptions = {}, foods: readonly Food[] = FOODS): Food[] {
  const q = normalize(query)
  const without = opts.without ?? []
  return foods
    .filter((f) => {
      if (opts.category && f.category !== opts.category) return false
      if (without.length > 0 && f.allergens?.some((a) => without.includes(a))) return false
      if (!q) return true
      const hay = normalize([f.name, f.description, ...(f.varieties ?? []).map((v) => v.name)].join(' | '))
      return hay.includes(q)
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'it'))
}

export function foodById(id: string, foods: readonly Food[] = FOODS): Food | undefined {
  return foods.find((f) => f.id === id)
}

/** The glossary entry of a seasonal.ts product. */
export function foodBySeasonalName(name: string, foods: readonly Food[] = FOODS): Food | undefined {
  return foods.find((f) => f.seasonalName === name)
}

/** Months (1-12) the food is in season, from seasonal.ts; null when it has no seasonal product. */
export function seasonOf(food: Food): readonly number[] | null {
  if (!food.seasonalName) return null
  return PRODUCTS.find((p) => p.name === food.seasonalName)?.months ?? null
}

export function inSeasonNow(food: Food, month: number): boolean {
  const months = seasonOf(food)
  return months !== null && months.includes(wrapMonth(month))
}

/** "set–mar" style summary of a month set, wrapping the year end. */
export function monthRanges(months: readonly number[]): string {
  const has = new Set(months.map(wrapMonth))
  const parts: string[] = []
  for (let m = 1; m <= 12; m++) {
    if (!has.has(m) || has.has(wrapMonth(m - 1))) continue
    let end = m
    while (has.has(wrapMonth(end + 1)) && wrapMonth(end + 1) !== m) end = wrapMonth(end + 1)
    const a = (MONTH_NAMES[m - 1] ?? '').slice(0, 3)
    const b = (MONTH_NAMES[end - 1] ?? '').slice(0, 3)
    parts.push(a === b ? a : `${a}–${b}`)
  }
  return has.size === 12 ? 'tutto l’anno' : parts.join(', ')
}

/** Grams in a portion text like "1 mela media, 150 g"; null when it has no "NNN g". */
export function parsePortionGrams(portion: string | undefined): number | null {
  const m = portion?.match(/(\d+(?:[.,]\d+)?)\s*g\b/)
  return m?.[1] ? Number(m[1].replace(',', '.')) : null
}

/** kcal of the typical portion, rounded; null when the portion has no grams. */
export function portionKcal(n: Nutrition): number | null {
  const g = parsePortionGrams(n.portion)
  return g === null ? null : Math.round((n.kcal * g) / 100)
}
