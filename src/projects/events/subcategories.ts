import { SUBCATEGORIES, type Subcategory } from './shared/vocabulary.ts'

// Subcategory helpers for the page. The ids and labels are the shared
// vocabulary (shared/vocabulary.ts), the same copy the crawler publishes.

export { SUBCATEGORIES, type Subcategory }

const BY_CATEGORY: Readonly<Record<string, readonly Subcategory[] | undefined>> = SUBCATEGORIES

/** The subcategories of a category (empty for the ones without). */
export function subcategoriesOf(category: string): readonly Subcategory[] {
  return BY_CATEGORY[category] ?? []
}

/** Label of a subcategory id within its category; null when unknown (e.g. a newer crawler). */
export function subcategoryLabel(category: string, id: string | undefined): string | null {
  if (!id) return null
  return subcategoriesOf(category).find((s) => s.id === id)?.label ?? null
}

/** The category an id belongs to (ids are unique across categories); null when unknown. */
export function categoryOfSubcategory(id: string): string | null {
  for (const [cat, list] of Object.entries(SUBCATEGORIES)) if (list.some((s) => s.id === id)) return cat
  return null
}

/** Label of a subcategory id wherever its category is not at hand (chips, summaries); the id when unknown. */
export function subLabel(id: string): string {
  const cat = categoryOfSubcategory(id)
  return (cat && subcategoryLabel(cat, id)) || id
}

/**
 * Subcategories shown by default (owner, 2026-11-02): the four big categories
 * are in the default view only through these, so what the crawler could not
 * place (most theatre) stays one tap away instead of flooding the list.
 */
export const DEFAULT_SUBS: readonly string[] = [
  'libri',
  'conferenze',
  'classica',
  'arte',
  'fotografia',
  'prosa',
  'stand-up',
]
