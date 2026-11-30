import { normalizeText } from './filters'
import { PLACES, placeNames } from './shared/places.ts'

/**
 * Town -> area for hand-added events, from the shared town table
 * (shared/places.ts, the crawler's too). Unknown towns fall back to
 * Trentino, like areaOf() in model/taxonomy.ts.
 */
const TOWN_AREA = new Map<string, string>()
for (const p of PLACES) for (const t of placeNames(p)) TOWN_AREA.set(normalizeText(t), p.area)

export function cityArea(city: string): string {
  return TOWN_AREA.get(normalizeText(city)) ?? 'trentino'
}
