import { describe, expect, it } from 'vitest'
import { endingNow, inSeason, PRODUCTS, startingNext, wrapMonth, type Product } from './seasonal'

const sample: Product[] = [
  { name: 'A', kind: 'frutta', months: [11, 12, 1], trentino: false },
  { name: 'B', kind: 'verdura', months: [4, 5], trentino: true },
]

describe('seasonal helpers', () => {
  it('wraps months', () => {
    expect(wrapMonth(0)).toBe(12)
    expect(wrapMonth(13)).toBe(1)
    expect(wrapMonth(5)).toBe(5)
  })
  it('inSeason handles the year wrap', () => {
    expect(inSeason(1, sample).map((p) => p.name)).toEqual(['A'])
    expect(inSeason(4, sample).map((p) => p.name)).toEqual(['B'])
    expect(inSeason(7, sample)).toEqual([])
  })
  it('startingNext and endingNow', () => {
    expect(startingNext(10, sample).map((p) => p.name)).toEqual(['A'])
    expect(startingNext(3, sample).map((p) => p.name)).toEqual(['B'])
    expect(endingNow(1, sample).map((p) => p.name)).toEqual(['A'])
    expect(endingNow(12, sample)).toEqual([])
    expect(endingNow(5, sample).map((p) => p.name)).toEqual(['B'])
  })
})

describe('seasonal data', () => {
  it('has valid, unique products', () => {
    const names = new Set<string>()
    for (const p of PRODUCTS) {
      expect(names.has(p.name), p.name).toBe(false)
      names.add(p.name)
      expect(p.months.length, p.name).toBeGreaterThan(0)
      expect(new Set(p.months).size, p.name).toBe(p.months.length)
      for (const m of p.months) expect(m >= 1 && m <= 12, p.name).toBe(true)
    }
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(60)
  })
  it('has something in season every month, with Trentino items', () => {
    for (let m = 1; m <= 12; m++) {
      expect(inSeason(m).length, `month ${m}`).toBeGreaterThanOrEqual(5)
      expect(
        inSeason(m).some((p) => p.trentino),
        `trentino ${m}`,
      ).toBe(true)
    }
  })
  it('keeps the alpine springs late: no asparagus or strawberries before April / May', () => {
    expect(inSeason(3).map((p) => p.name)).not.toContain('Asparagi')
    expect(inSeason(4).map((p) => p.name)).not.toContain('Fragole')
    expect(inSeason(5).map((p) => p.name)).toContain('Asparagi')
  })
})
