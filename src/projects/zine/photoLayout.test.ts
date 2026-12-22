import { describe, expect, it } from 'vitest'
import { PAGE_SIZES } from './kind'
import { fitBox, fullPage, maxPhotos, photoPageCount } from './photoLayout'

describe('photo zine pages', () => {
  it('a booklet grows by 4 pages, up to its cap; a mini is always 8', () => {
    expect([1, 4, 5, 13, 32, 90].map((n) => photoPageCount('booklet', n))).toEqual([4, 4, 8, 16, 32, 32])
    expect([1, 8, 20].map((n) => photoPageCount('mini', n))).toEqual([8, 8, 8])
    expect(maxPhotos('mini')).toBe(8)
  })
})

describe('fitBox', () => {
  const page = fullPage(PAGE_SIZES.booklet)
  it('cover leaves no white, centred, whatever the photo ratio', () => {
    for (const ar of [0.5, 0.75, 1, 4 / 3, Math.SQRT2, 3]) {
      const b = fitBox(ar, page, 'cover')
      expect(b.w).toBeGreaterThanOrEqual(page.w)
      expect(b.h).toBeGreaterThanOrEqual(page.h - 0.3)
      expect(b.x + b.w / 2).toBeCloseTo(page.w / 2, 0)
      expect(b.y + b.h / 2).toBeCloseTo(page.h / 2, 0)
      expect(b.h / b.w).toBeCloseTo(ar, 1)
    }
  })
  it('contain keeps the whole photo inside the box', () => {
    expect(fitBox(0.5, { x: 10, y: 10, w: 100, h: 100 }, 'contain')).toEqual({ x: 10, y: 35, w: 100, h: 50 })
  })
})
