import type { CourseId, CucinaRecipe } from '../../lib/db'
import { inMenu } from '../../lib/cucinaMenu'
import { normalize } from './normalize'

// Ricettario (CU14): pure logic. The recipes themselves are the owner's data
// (Dexie cucinaRecipes), never in this public repo. The links from ingredients to
// the glossary are in recipeFoods.ts, so the meal diary does not load the glossary.

/** The eight places of the Menu, in serving order; every recipe belongs to one. */
export const COURSES: readonly { id: CourseId; label: string; emoji: string }[] = [
  { id: 'antipasto', label: 'Antipasto', emoji: '🥖' },
  { id: 'zuppa', label: 'Zuppa', emoji: '🍲' },
  { id: 'pesce', label: 'Pesce', emoji: '🐟' },
  { id: 'carne', label: 'Carne', emoji: '🥩' },
  { id: 'piatto-principale', label: 'Piatto principale', emoji: '🍝' },
  { id: 'insalata', label: 'Insalata', emoji: '🥗' },
  { id: 'dolce', label: 'Dolce', emoji: '🍰' },
  { id: 'bevanda', label: 'Bevanda', emoji: '🥂' },
]

export const courseOf = (id: CourseId) => COURSES.find((c) => c.id === id)!

export interface MenuPlace {
  course: (typeof COURSES)[number]
  dish: CucinaRecipe | null
  maybe: CucinaRecipe[]
}

/** The Menu: one dish per place. If two devices filled the same place offline, the latest wins. */
export function menuPlaces(recipes: readonly CucinaRecipe[]): MenuPlace[] {
  return COURSES.map((course) => {
    const mine = recipes.filter((r) => r.course === course.id)
    const dish = mine.filter(inMenu).sort((a, b) => (b.menuFrom ?? 0) - (a.menuFrom ?? 0))[0] ?? null
    return { course, dish, maybe: dish ? [] : mine.filter((r) => r.maybe) }
  })
}

/** Mean of the votes, one decimal; null when it was never voted. */
export function averageVote(r: CucinaRecipe): number | null {
  if (r.cooks.length === 0) return null
  return Math.round((r.cooks.reduce((sum, c) => sum + c.vote, 0) / r.cooks.length) * 10) / 10
}

/** Non-empty lines, without the leading "-", "•" or "1." people type. */
export function lines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').trim())
    .filter(Boolean)
}

// --- Seasonal variants -------------------------------------------------------

export const SEASONS = [
  { name: 'Primavera', emoji: '🌷', months: [3, 4, 5] },
  { name: 'Estate', emoji: '☀️', months: [6, 7, 8] },
  { name: 'Autunno', emoji: '🍂', months: [9, 10, 11] },
  { name: 'Inverno', emoji: '❄️', months: [12, 1, 2] },
] as const

export interface Variant {
  season: (typeof SEASONS)[number]
  text: string
}

/** A note line like "Estate: pesche" is a seasonal variant and "Cucina: giapponese" the cuisine; the rest stays the note. */
export function splitNote(note: string): { text: string; variants: Variant[]; cuisine: string | null } {
  const variants: Variant[] = []
  let cuisine: string | null = null
  const text = note.split('\n').filter((line) => {
    const kind = line
      .match(/^\s*cucina\s*:\s*(\S.*)$/i)?.[1]
      ?.trim()
      .toLowerCase()
    if (kind) {
      cuisine = kind.charAt(0).toUpperCase() + kind.slice(1)
      return false
    }
    const m = line.match(/^\s*(primavera|estate|autunno|inverno)\s*:\s*(\S.*)$/i)
    const season = m && SEASONS.find((s) => s.name.toLowerCase() === m[1]!.toLowerCase())
    if (season) variants.push({ season, text: m[2]!.trim() })
    return !season
  })
  return { text: text.join('\n').trim(), variants, cuisine }
}

// --- Words -----------------------------------------------------------------

/** Rough Italian stem, so singular and plural meet: uovo/uova, limone/limoni, pesca/pesche, finocchio/finocchi. */
const stem = (w: string) =>
  w === 'pesce' || w === 'pesci' // fish: cut like the others it would meet pesca/pesche
    ? 'pesce'
    : w.length < 4
      ? w
      : w
          .replace(/[aeio]$/, '')
          .replace(/i$/, '')
          .replace(/h$/, '')

export function words(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9]+/)
    .filter((w) => w && w !== 'per') // "riso per sushi" is not "pere"
    .map(stem)
}

function indexOfRun(hay: readonly (string | null)[], run: readonly string[]): number {
  if (run.length === 0) return -1
  for (let i = 0; i + run.length <= hay.length; i++) if (run.every((w, j) => hay[i + j] === w)) return i
  return -1
}

/** Every phrase found in the text: longest first, no word used twice, returned in reading order. */
export function findAll<T>(text: string, phrases: readonly { run: string[]; value: T }[]): T[] {
  const hay: (string | null)[] = words(text)
  const found: { at: number; value: T }[] = []
  for (const { run, value } of phrases) {
    const at = indexOfRun(hay, run)
    if (at < 0) continue
    hay.fill(null, at, at + run.length)
    if (!found.some((f) => f.value === value)) found.push({ at, value })
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.value)
}

export const byLength = (a: { run: string[] }, b: { run: string[] }) => b.run.length - a.run.length

// --- Variants of a dish ---------------------------------------------------------

const startsWith = (name: readonly string[], head: readonly string[]) =>
  head.length > 0 && head.every((w, i) => name[i] === w)

/** The other versions of a dish, by name: "Tiramisù alle pesche" is a variant of "Tiramisù",
 *  and so a sibling of "Tiramisù all'arancia". The plain dish comes first. */
export function dishVariants(recipe: CucinaRecipe, recipes: readonly CucinaRecipe[]): CucinaRecipe[] {
  const named = recipes.map((r) => ({ r, w: words(r.name) }))
  const mine = words(recipe.name)
  const root = named.filter(({ w }) => startsWith(mine, w)).sort((a, b) => a.w.length - b.w.length)[0]?.w ?? mine
  return named
    .filter(({ r, w }) => r.id !== recipe.id && startsWith(w, root))
    .sort((a, b) => a.w.length - b.w.length || a.r.name.localeCompare(b.r.name))
    .map(({ r }) => r)
}

/** The variant a seasonal line talks about: "Estate: pesche" -> Tiramisù alle pesche. */
export function variantFor(text: string, recipe: CucinaRecipe, variants: readonly CucinaRecipe[]): CucinaRecipe | null {
  const mine = words(recipe.name)
  const wanted = words(text).filter((w) => w.length > 3)
  return variants.find((v) => words(v.name).some((w) => !mine.includes(w) && wanted.includes(w))) ?? null
}

// --- Meal diary -> recipes ---------------------------------------------------

/** The recipes named in a meal-diary line: "tiramisu della nonna" -> Tiramisù. */
export function recipesInMeal(text: string, recipes: readonly CucinaRecipe[]): CucinaRecipe[] {
  return findAll(text, recipes.map((r) => ({ run: words(r.name), value: r })).sort(byLength))
}
