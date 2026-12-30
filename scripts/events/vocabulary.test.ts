// The shared events vocabulary (src/projects/events/shared/) seen from the
// crawler: every id a source or a hand-curated file uses exists there, and the
// crawler's tables agree with it.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ADAPTERS } from './adapters/index.ts'
import { areaOfCity } from './areas.ts'
import { CATEGORIES as RULES } from './tags.ts'
import { AREAS, CATEGORIES, SUBCATEGORIES } from '../../src/projects/events/shared/vocabulary.ts'
import { PLACES, placeNames } from '../../src/projects/events/shared/places.ts'

const CATEGORY_IDS = new Set<string>(CATEGORIES.map((c) => c.id))
const AREA_IDS = new Set<string>(AREAS.map((a) => a.id))
/** Tags that are not categories (tags.ts TagId). */
const OTHER_TAGS = new Set(['kids', 'social-friend', 'social-people', 'solo-ok', 'adjacent', 'recurring', 'cycle'])

interface Curated {
  city?: string
  category?: string
  tags?: string[]
}
function curated(file: string, key: 'events' | 'activities'): Curated[] {
  const data = JSON.parse(readFileSync(new URL(`./${file}`, import.meta.url), 'utf8')) as Record<string, Curated[]>
  return data[key] ?? []
}
const HAND_FILES: [string, Curated[]][] = [
  ['spot.json', curated('spot.json', 'events')],
  ['curated.json', curated('curated.json', 'events')],
  ['recurring.json', curated('recurring.json', 'activities')],
]

describe('categories', () => {
  it('the keyword rules follow the vocabulary, in the same order (adjacent is a tag)', () => {
    expect(RULES.map((c) => c.id)).toEqual(CATEGORIES.map((c) => c.id).filter((id) => id !== 'adjacent'))
  })
  it('every category an adapter falls back to exists', () => {
    for (const a of ADAPTERS) {
      expect(CATEGORY_IDS.has(a.defaultCategory), `${a.id} defaultCategory`).toBe(true)
      if (a.longSeriesCategory) expect(CATEGORY_IDS.has(a.longSeriesCategory), `${a.id} longSeriesCategory`).toBe(true)
    }
  })
  it('every category and tag in the hand-curated files exists', () => {
    for (const [file, entries] of HAND_FILES) {
      for (const e of entries) {
        if (e.category !== undefined) expect(CATEGORY_IDS.has(e.category), `${file}: ${e.category}`).toBe(true)
        for (const t of e.tags ?? []) expect(CATEGORY_IDS.has(t) || OTHER_TAGS.has(t), `${file}: tag ${t}`).toBe(true)
      }
    }
  })
  it('subcategories belong to known categories and have unique ids', () => {
    for (const cat of Object.keys(SUBCATEGORIES)) expect(CATEGORY_IDS.has(cat), cat).toBe(true)
    const ids = Object.values(SUBCATEGORIES).flatMap((l) => (l ?? []).map((s) => s.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('areas and places', () => {
  it('every adapter area exists', () => {
    for (const a of ADAPTERS) if (a.area) expect(AREA_IDS.has(a.area), `${a.id} area`).toBe(true)
  })
  it('every place has a known area', () => {
    for (const p of PLACES) expect(AREA_IDS.has(p.area), p.name).toBe(true)
  })
  it("the crawler's city map gives every place (and every aka) its row's area", () => {
    for (const p of PLACES) {
      if (p.sourceArea) continue
      for (const n of placeNames(p)) expect(areaOfCity(n), n).toBe(p.area)
    }
  })
  it('a sourceArea name is left to the source', () => {
    for (const p of PLACES.filter((x) => x.sourceArea)) {
      for (const n of placeNames(p)) expect(areaOfCity(n), n).toBeUndefined()
    }
  })
  it('every town in the hand-curated files is a known place (else spot events land in "abroad")', () => {
    for (const [file, entries] of HAND_FILES) {
      for (const e of entries) if (e.city) expect(areaOfCity(e.city), `${file}: ${e.city}`).toBeDefined()
    }
  })
})
