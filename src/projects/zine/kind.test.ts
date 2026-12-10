import { describe, expect, it } from 'vitest'
import { MINI_PAGES, PAGE_SIZES, kindOf, pageSizeOf } from './kind'

describe('zine kind', () => {
  it('docs without a kind (old saves and .json) are booklets', () => {
    expect(kindOf({})).toBe('booklet')
    expect(kindOf(null)).toBe('booklet')
    expect(kindOf({ kind: 'booklet' })).toBe('booklet')
    expect(kindOf({ kind: 'nonsense' })).toBe('booklet')
    expect(kindOf({ kind: 'mini' })).toBe('mini')
  })
  it('page size per kind: A5 booklet, A4/8 mini with the same ratio', () => {
    expect(pageSizeOf({})).toEqual({ w: 148, h: 210 })
    expect(pageSizeOf({ kind: 'mini' })).toEqual({ w: 74.25, h: 105 })
    // 8 mini pages tile one A4 landscape sheet (297 x 210) exactly
    expect(PAGE_SIZES.mini.w * 4).toBe(297)
    expect(PAGE_SIZES.mini.h * 2).toBe(210)
    expect(MINI_PAGES).toBe(8)
  })
})
