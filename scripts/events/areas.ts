// Areas and coverage rings — the ONE place that says where an event is and
// how far from the owner it is (ROADMAP "Coverage plan: rings around the
// owner"). Every event gets:
//
// - `area`: a region-sized bucket for the page's Area filter. The city map
//   below wins when it knows the town; otherwise the adapter's own `area`
//   (default `trentino`) applies.
// - `ring`: `home` (ring 1, every category), `near` (ring 2, interests only,
//   filtered at crawl time by NEAR_INTERESTS) or `spot` (hand-curated big
//   events in far cities, spot.json). Set per adapter (default `home`).
//
// The vocabulary (area ids, labels) and the town table are shared with the
// page: src/projects/events/shared/vocabulary.ts and places.ts. Adding a town
// = one row in places.ts; adding an area = one entry in AREAS there.
import type { TagId } from './tags.ts'
import { normalize } from './text.ts'
import { AREAS, type AreaId } from '../../src/projects/events/shared/vocabulary.ts'
import { PLACES, placeNames } from '../../src/projects/events/shared/places.ts'

export { AREAS, type AreaId }

export type Ring = 'home' | 'near' | 'spot'

/**
 * Ring 2 (`near`) sources keep only events whose category or tags include
 * one of these; `kids` events are dropped there as well.
 */
// `food` split off "Festivals & food" on 2026-09-30, so it stays an interest.
// `theatre` left on 2026-10-03: a play is only worth about an hour of driving
// (the page also hides theatre beyond 60 min, see distance.ts).
export const NEAR_INTERESTS: readonly TagId[] = [
  'creative',
  'boardgames',
  'festivals',
  'food',
  'nerd',
  'exhibitions',
  'concerts',
]

/** Normalised town name → area. Parenthesised suffixes ("Essen (DE)") are ignored. */
const CITY_AREA = new Map<string, AreaId>()
for (const p of PLACES) {
  if (p.sourceArea) continue
  for (const t of placeNames(p)) CITY_AREA.set(cityKey(t), p.area)
}

function cityKey(city: string): string {
  return normalize(city.replace(/\([^)]*\)/g, ' '))
}

/** The area of a town, when the map knows it. */
export function areaOfCity(city: string): AreaId | undefined {
  return CITY_AREA.get(cityKey(city))
}

/** City map first, then the adapter's area. */
export function areaFor(city: string, adapterArea: AreaId): AreaId {
  return areaOfCity(city) ?? adapterArea
}

/** A ring-2 event is kept only when it matches an interest and is not for kids. */
export function keepForRing(ring: Ring, tags: readonly TagId[], interests: readonly TagId[] = NEAR_INTERESTS): boolean {
  if (ring !== 'near') return true
  if (tags.includes('kids')) return false
  return tags.some((t) => interests.includes(t))
}

const RING_ORDER: Record<Ring, number> = { home: 0, near: 1, spot: 2 }

/** The closer of two rings (dedup of the same event from two sources). */
export function closerRing(a: Ring, b: Ring): Ring {
  return RING_ORDER[a] <= RING_ORDER[b] ? a : b
}
