import { minutesLabel } from './distance'
import type { EventItem } from './types'
import { normalize } from '../../lib/fuzzy'
import { PLACES, placeNames } from './shared/places.ts'

// Travel hint for the event card/detail: "≈ 1 h da Trento". Pure, no React.
//
// The figures are the shared town table's (shared/places.ts), hand-maintained
// and APPROXIMATE: driving time by car in normal traffic, [from Trento, from
// Rovereto]. Only towns with a `trento` figure get a hint; the Rovereto one is
// that row's `rovereto` minutes rounded to 5. There is no routing and no
// network. Trento and Rovereto themselves, "Trentino" and "Online" have none.

/** Lowercase, accent-free, no "(VR)"-style suffix (local copy: imports nothing from filters.ts). */
function key(city: string): string {
  return normalize(city.replace(/\([^)]*\)/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

const LOOKUP = new Map<string, readonly [trento: number, rovereto: number]>()
for (const p of PLACES) {
  if (p.trento === undefined || p.rovereto === undefined) continue
  const v = [p.trento, Math.round(p.rovereto / 5) * 5] as const
  for (const t of placeNames(p)) LOOKUP.set(key(t), v)
}

export interface Travel {
  origin: 'Trento' | 'Rovereto'
  minutes: number
}

/** The nearer origin and its minutes (a tie goes to Trento); null for unknown towns, Trento, Rovereto. */
export function travelFrom(city: string): Travel | null {
  const v = LOOKUP.get(key(city))
  if (!v) return null
  const [trento, rovereto] = v
  return trento <= rovereto ? { origin: 'Trento', minutes: trento } : { origin: 'Rovereto', minutes: rovereto }
}

/** "≈ 1 h da Trento", "≈ 30 min da Rovereto"; empty when there is no hint. */
export function travelLabel(e: Pick<EventItem, 'city'>): string {
  const t = travelFrom(e.city)
  return t ? `≈ ${minutesLabel(t.minutes)} da ${t.origin}` : ''
}
