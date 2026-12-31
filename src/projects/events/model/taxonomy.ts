import type { EventItem } from '../types'
import { AREAS, CATEGORIES, SUBCATEGORIES } from '../shared/vocabulary.ts'

// What an event is about and where it is: categories, areas, rings. The ids
// and labels are the shared vocabulary (shared/vocabulary.ts), the same copy
// the crawler publishes; this file only adds the page's reading of them.

export { AREAS, CATEGORIES }

/**
 * Shown by default when no favourite categories are set (the owner's picks,
 * 2026-10-03; cinema dropped 2026-11-02, it lives in Spettacoli). Theatre,
 * concerts, exhibitions and talks are in only through DEFAULT_SUBS
 * (subcategories.ts). Guided tours left with RV17. Food, tours and "other" stay reachable from Filters. Starring categories there replaces this list.
 */
export const DEFAULT_CATEGORIES: readonly string[] = [
  'boardgames',
  'nerd',
  'creative',
  'courses',
  'festivals',
  'outdoor',
  // Only through DEFAULT_SUBS (subcategories.ts).
  'theatre',
  'concerts',
  'exhibitions',
  'talks',
]
const KNOWN = new Set<string>(CATEGORIES.map((c) => c.id))

/** Unknown category ids (a newer crawler) are treated like `other`. */
export function categoryOf(e: EventItem): string {
  return KNOWN.has(e.category) ? e.category : 'other'
}

/**
 * Children's / family events (the crawler's `kids` tag). The owner never
 * wants them, so the page leaves them out entirely; the tag stays in
 * events.json for other consumers.
 */
export function isKidsEvent(e: EventItem): boolean {
  return Array.isArray(e.tags) && e.tags.includes('kids')
}

/**
 * A category chip matches the event's primary category or any of its tags,
 * so e.g. a workshop filed under Talks with a `creative` tag shows under
 * Creative too.
 */
export function inCategory(e: EventItem, id: string): boolean {
  return categoryOf(e) === id || (Array.isArray(e.tags) && e.tags.includes(id))
}

export function categoryLabel(id: string): string {
  // The favourites (and so the week export) hold subcategory ids too.
  const known = [...CATEGORIES, ...Object.values(SUBCATEGORIES).flat()]
  return known.find((c) => c.id === id)?.label ?? 'Altro'
}

const AREA_RANK = new Map<string, number>(AREAS.map((a, i) => [a.id, i]))

/** Files from before `area` existed only had these non-Trentino cities. */
const LEGACY_CITY_AREA: Record<string, string> = { Bolzano: 'alto-adige', Verona: 'verona-garda' }

/** The event's area; older files without `area` → derived from the city, else Trentino. */
export function areaOf(e: EventItem): string {
  return e.area || LEGACY_CITY_AREA[e.city] || 'trentino'
}

/** Unknown ids (a newer crawler) are shown as-is. */
export function areaLabel(id: string): string {
  return AREAS.find((a) => a.id === id)?.label ?? id
}

/** Sort key for area ids: known ones nearest first, unknown ones last. */
export function areaRank(id: string): number {
  return AREA_RANK.get(id) ?? AREAS.length
}

/** Hand-curated big event in a far city (spot.json). */
export function isSpot(e: EventItem): boolean {
  return e.ring === 'spot'
}

const RING_RANK: Record<string, number> = { home: 0, near: 1, spot: 2 }

/** Ring proximity: home, near, spot; no ring (or an unknown one) sorts last. */
export function ringRank(e: Pick<EventItem, 'ring'>): number {
  return (e.ring !== undefined ? RING_RANK[e.ring] : undefined) ?? 3
}
