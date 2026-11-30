import { describe, expect, it } from 'vitest'
import { normalize } from '../../../lib/fuzzy'
import { PLACES, placeNames } from './places.ts'
import { AREAS } from './vocabulary.ts'
import { ZONES } from '../zones'
import { cityArea } from '../towns'
import { driveMinutes } from '../distance'
import { travelFrom } from '../travel'
import { zoneOf } from '../zones'

const key = (s: string) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

describe('PLACES', () => {
  it('every town has a known area', () => {
    const areas = new Set<string>(AREAS.map((a) => a.id))
    for (const p of PLACES) expect(areas.has(p.area), p.name).toBe(true)
  })
  it('one row per town: no name or aka appears twice (case, accents, punctuation ignored)', () => {
    const seen = new Map<string, string>()
    for (const p of PLACES) {
      for (const n of placeNames(p)) {
        expect(seen.get(key(n)), `${n} is also in ${seen.get(key(n))}`).toBeUndefined()
        seen.set(key(n), p.name)
      }
    }
  })
  it('zones are Trentino only and known to zones.ts', () => {
    const zones = new Set(ZONES.map((z) => z.id))
    for (const p of PLACES.filter((x) => x.zone)) {
      expect(p.area, p.name).toBe('trentino')
      expect(zones.has(p.zone as string), p.name).toBe(true)
    }
  })
  it('a travel figure from Trento comes with one from Rovereto', () => {
    for (const p of PLACES.filter((x) => x.trento !== undefined)) expect(p.rovereto, p.name).toBeDefined()
  })
  it('every reader sees every name of a row', () => {
    for (const p of PLACES) {
      for (const n of placeNames(p)) {
        expect(cityArea(n), n).toBe(p.area)
        expect(driveMinutes(n), n).toBe(p.rovereto ?? null)
        if (p.zone) expect(zoneOf({ city: n, area: p.area }), n).toBe(p.zone)
        expect(travelFrom(n) !== null, n).toBe(p.trento !== undefined)
      }
    }
  })
  it('the travel hint rounds the Rovereto minutes to 5', () => {
    // Mori: 12 min from Rovereto, 35 from Trento.
    expect(travelFrom('Mori')).toEqual({ origin: 'Rovereto', minutes: 10 })
    expect(driveMinutes('Mori')).toBe(12)
  })
})
