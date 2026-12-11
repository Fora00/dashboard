import { describe, expect, it } from 'vitest'
import { panX, panY, recentre, WRITE_MAX, writeZoom } from './writeZoom'

describe('zine zoom while writing', () => {
  it('zooms so the font reads at ~17 screen px', () => {
    // 22.7 px font at a fit scale of 0.25 reads at ~5.7 px: 3× brings it to 17.
    expect(writeZoom(22.68, 0.25, 1)).toBeCloseTo(17 / (22.68 * 0.25), 5)
    expect(writeZoom(22.68, 0.25, 1) * 22.68 * 0.25).toBeCloseTo(17, 5)
  })
  it('never zooms out below the current zoom', () => {
    // A big title is already readable: the zoom stays where it is.
    expect(writeZoom(200, 0.5, 1)).toBe(1)
    expect(writeZoom(200, 0.5, 2.5)).toBe(2.5)
  })
  it('caps the zoom, unless the view is already further in', () => {
    expect(writeZoom(2, 0.2, 1)).toBe(WRITE_MAX)
    expect(writeZoom(2, 0.2, 7)).toBe(7)
  })
  it('leaves the zoom alone on bad input', () => {
    expect(writeZoom(0, 0.3, 1.5)).toBe(1.5)
    expect(writeZoom(Number.NaN, 0.3, 1.5)).toBe(1.5)
  })
  it('puts the caret line in the middle of the free area', () => {
    const s = 2,
      origin = 40,
      v = panY(300, s, origin, 8, 208)
    expect(origin + v + 300 * s).toBe(108)
  })
  it('centres a text box that fits, else starts it at the padding', () => {
    const s = 3,
      origin = 10
    // 100 px wide box -> 300 screen px in a 390 px stage: centred.
    let v = panX(50, 150, 60, s, origin, 390)
    expect(origin + v + 50 * s).toBe(45)
    expect(origin + v + 150 * s).toBe(345)
    // 200 px wide box -> 600 screen px: starts at 12, caret near its start stays visible.
    v = panX(50, 250, 60, s, origin, 390)
    expect(origin + v + 50 * s).toBe(12)
    // Caret near the end would be off the right: it goes to two thirds of the width.
    v = panX(50, 250, 240, s, origin, 390)
    expect(origin + v + 240 * s).toBe(260)
  })
  it('recentres only when the caret leaves the area', () => {
    expect(recentre(50, 70, 10, 200)).toBe(0)
    expect(recentre(190, 210, 10, 200)).toBe(105 - 200)
    expect(recentre(0, 20, 10, 200)).toBe(105 - 10)
  })
})
