import { describe, expect, it } from 'vitest'
import { isLocked, layerOrder, moveLayer, moveLayerTo, type Layer } from './layers'

const page = (): Layer[] => [
  { id: 'box', z: 1 },
  { id: 'title', z: 3 },
  { id: 'tape', z: 4 },
  { id: 'small', z: 2 },
]
const ids = (els: Layer[]) => layerOrder(els).map((e) => e.id)

describe('zine layers', () => {
  it('lists the elements top first, by z', () => {
    expect(ids(page())).toEqual(['tape', 'title', 'small', 'box'])
  })
  it('equal z: the later element is on top (as the page draws it)', () => {
    expect(
      ids([
        { id: 'a', z: 1 },
        { id: 'b', z: 1 },
        { id: 'c', z: 0 },
      ]),
    ).toEqual(['b', 'a', 'c'])
  })
  it('Su / Giù move one step and renumber z top = n … bottom = 1', () => {
    const els = page()
    expect(moveLayer(els, 'small', -1)).toBe(true)
    expect(ids(els)).toEqual(['tape', 'small', 'title', 'box'])
    expect(els.map((e) => [e.id, e.z])).toEqual([
      ['box', 1],
      ['title', 2],
      ['tape', 4],
      ['small', 3],
    ])
    expect(moveLayer(els, 'box', 1)).toBe(false)
    expect(moveLayer(els, 'tape', -1)).toBe(false)
    expect(moveLayer(els, 'tape', 1)).toBe(true)
    expect(ids(els)).toEqual(['small', 'tape', 'title', 'box'])
  })
  it('drag to a position (top = 0), clamped; same place = no change', () => {
    const els = page()
    expect(moveLayerTo(els, 'box', 0)).toBe(true)
    expect(ids(els)).toEqual(['box', 'tape', 'title', 'small'])
    expect(moveLayerTo(els, 'box', 99)).toBe(true)
    expect(ids(els)).toEqual(['tape', 'title', 'small', 'box'])
    expect(moveLayerTo(els, 'box', 3)).toBe(false)
    expect(moveLayerTo(els, 'nope', 0)).toBe(false)
  })
  it('old elements have no lock: unlocked', () => {
    expect(isLocked({})).toBe(false)
    expect(isLocked({ locked: undefined })).toBe(false)
    expect(isLocked({ locked: false })).toBe(false)
    expect(isLocked({ locked: true })).toBe(true)
  })
})
