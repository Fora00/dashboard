import type { EventItem } from './types'
import { normalize } from '../../lib/fuzzy'
import { PLACES, placeNames } from './shared/places.ts'

// Rough driving time from Rovereto, in minutes, for the towns the events come
// from: the `rovereto` column of the shared town table (shared/places.ts).
// Hand-estimated (not routed): good enough to say "close" or "a trip".
// Unknown towns, "Trentino", "Online" have no entry and are never "near".

/** "Near" = at most about as far as Baselga di Pinè (the owner's yardstick). */
export const NEAR_MINUTES = 50

/** Lowercase, accent-free, trimmed (imports fuzzy.ts, not filters.ts). */
const normalizeText = (s: string): string => normalize(s).trim()

const TABLE = new Map<string, number>()
for (const p of PLACES) {
  if (p.rovereto === undefined) continue
  for (const t of placeNames(p)) TABLE.set(normalizeText(t), p.rovereto)
}

/** Approximate driving minutes from Rovereto, or null when the town is not known. */
export function driveMinutes(city: string): number | null {
  const key = normalizeText(city.replace(/\([^)]*\)/g, ' ')).replace(/\s+/g, ' ')
  return TABLE.get(key) ?? null
}

/** Distance filter steps (max driving minutes). NEAR_MINUTES is the quick "Vicino" chip. */
export const DISTANCE_STEPS = [30, NEAR_MINUTES, 75, 120] as const

/** Is the event's town known and within `max` minutes? (Unknown towns never match a limit.) */
export function withinMinutes(e: Pick<EventItem, 'city'>, max: number): boolean {
  const m = driveMinutes(e.city)
  return m !== null && m <= max
}

export function isNear(e: Pick<EventItem, 'city'>): boolean {
  return withinMinutes(e, NEAR_MINUTES)
}

/** "30 min", "1 h 15": a limit as text. */
export function minutesLabel(m: number): string {
  return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`
}

/** "35 min", "1 h 20"; empty when unknown. */
export function driveLabel(city: string): string {
  const m = driveMinutes(city)
  if (m === null) return ''
  return m === 0 ? '' : minutesLabel(m)
}

/**
 * Categories only worth a shorter trip than NEAR_MINUTES allows elsewhere:
 * a play is worth about an hour of driving. Towns with no known time are kept.
 */
export const CATEGORY_MAX_MINUTES: Record<string, number> = { theatre: 60 }

export function tooFarForCategory(e: Pick<EventItem, 'city' | 'category'>): boolean {
  const max = CATEGORY_MAX_MINUTES[e.category]
  const m = driveMinutes(e.city)
  return max !== undefined && m !== null && m > max
}

/**
 * Sources whose events are only worth listing in a few towns (owner,
 * 2026-11-02): Ludimus lists board-game nights all over the region, but only
 * Trento, Rovereto and Piné are a normal evening out. Others stay in the file.
 */
export const SOURCE_CITIES: Record<string, readonly string[]> = {
  ludimus: ['Trento', 'Rovereto', 'Baselga di Piné'],
}

export function outsideSourceCities(e: Pick<EventItem, 'city' | 'source'>): boolean {
  const cities = SOURCE_CITIES[e.source]
  if (cities === undefined) return false
  return !cities.some((c) => normalize(c) === normalize(e.city))
}
