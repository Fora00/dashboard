import { describe, expect, it } from 'vitest'
import { aabb, pageTargets, snapAngle, snapMove, snapResize } from './snap'

const A5 = { w: 148, h: 210 }
const margins = { top: 8, bottom: 8, left: 12, right: 8 }

describe('zine snap (Calamita)', () => {
  it('targets: page edges, centre lines, margin guides, other boxes', () => {
    const t = pageTargets(A5, margins, [{ x: 20, y: 30, w: 40, h: 10 }])
    expect(t.xs).toEqual([0, 74, 148, 12, 140, 20, 40, 60])
    expect(t.ys).toEqual([0, 105, 210, 8, 202, 30, 35, 40])
    expect(pageTargets(A5, null, []).xs).toEqual([0, 74, 148])
  })
  it('moving: the centre snaps to the page centre within the tolerance', () => {
    const t = pageTargets(A5, margins, [])
    // centre at 75.5, 1.5 mm off the centre line; y far from everything
    const r = snapMove({ x: 53.5, y: 50, w: 44, h: 11 }, t, 2)
    expect(r.dx).toBeCloseTo(-1.5)
    expect(r.dy).toBe(0)
    expect(r.guides).toEqual([{ axis: 'x', at: 74 }])
  })
  it('moving: nothing within the tolerance = no snap, no guides', () => {
    const r = snapMove({ x: 45, y: 50, w: 44, h: 11 }, pageTargets(A5, margins, []), 2)
    expect(r).toEqual({ dx: 0, dy: 0, guides: [] })
  })
  it('moving: the nearest of several edges wins, each axis on its own', () => {
    const t = pageTargets(A5, margins, [{ x: 100, y: 100, w: 20, h: 20 }])
    // left 13 → margin 12 (1 mm); top 99.5 → other box top 100 (0.5 mm)
    const r = snapMove({ x: 13, y: 99.5, w: 30, h: 5 }, t, 2)
    expect(r.dx).toBeCloseTo(-1)
    expect(r.dy).toBeCloseTo(0.5)
    expect(r.guides).toContainEqual({ axis: 'x', at: 12 })
    expect(r.guides).toContainEqual({ axis: 'y', at: 100 })
  })
  it('a rotated element snaps by its bounding box', () => {
    const b = aabb({ x: 0, y: 0, w: 20, h: 10 }, 90)
    expect(b.x).toBeCloseTo(5)
    expect(b.y).toBeCloseTo(-5)
    expect(b.w).toBeCloseTo(10)
    expect(b.h).toBeCloseTo(20)
    expect(aabb({ x: 1, y: 2, w: 3, h: 4 })).toEqual({ x: 1, y: 2, w: 3, h: 4 })
  })
  it('resizing: the right edge snaps; the bottom only when asked', () => {
    const t = pageTargets(A5, margins, [])
    const r = snapResize({ x: 20, y: 20, w: 119, h: 50 }, t, 2)
    expect(r.w).toBeCloseTo(120) // right edge on the 140 margin guide
    expect(r.h).toBe(50)
    expect(r.guides).toEqual([{ axis: 'x', at: 140 }])
    const b = snapResize({ x: 20, y: 20, w: 50, h: 84 }, t, 2, { bottom: true })
    expect(b.h).toBeCloseTo(85) // bottom on the centre line 105
    expect(b.guides).toEqual([{ axis: 'y', at: 105 }])
  })
  it('resizing with a fixed ratio (image): the nearer snap sets both sides', () => {
    const t = pageTargets(A5, null, [])
    const r = snapResize({ x: 0, y: 0, w: 73, h: 36.5 }, t, 2, { ratio: 0.5 })
    expect(r.w).toBeCloseTo(74)
    expect(r.h).toBeCloseTo(37)
    const b = snapResize({ x: 0, y: 70, w: 70, h: 34 }, t, 2, { ratio: 0.5 })
    expect(b.h).toBeCloseTo(35) // bottom 104 → 105 (1 mm) beats nothing on x
    expect(b.w).toBeCloseTo(70)
  })
  it('rotation: right angles within 4°, 15° steps within 2°, free otherwise', () => {
    expect(snapAngle(3)).toBe(0)
    expect(snapAngle(-4)).toBe(-0)
    expect(snapAngle(87)).toBe(90)
    expect(snapAngle(182)).toBe(180)
    expect(snapAngle(-268)).toBe(-270)
    expect(snapAngle(44)).toBe(45)
    expect(snapAngle(16.5)).toBe(15)
    expect(snapAngle(-6)).toBe(-6)
    expect(snapAngle(40)).toBe(40)
  })
})
