import { describe, expect, it } from 'vitest'
import { capDay } from './dayCap'
import type { EventItem } from './types'

const ev = (id: string) => ({ id }) as EventItem

describe('capDay', () => {
  const list = ['a', 'b', 'c', 'd', 'e'].map(ev)
  it('keeps the first N in order and counts the rest', () => {
    const r = capDay(list, 3, () => false)
    expect(r.shown.map((e) => e.id)).toEqual(['a', 'b', 'c'])
    expect(r.hidden).toBe(2)
  })
  it('never hides kept events and does not count them in the cap', () => {
    const r = capDay(list, 2, (e) => e.id === 'e' || e.id === 'a')
    expect(r.shown.map((e) => e.id)).toEqual(['a', 'b', 'c', 'e'])
    expect(r.hidden).toBe(1)
  })
  it('a short day shows everything', () => {
    expect(capDay(list, 8, () => false).hidden).toBe(0)
  })
})

describe('capDay with low scores (EV1)', () => {
  const list = ['a', 'b', 'c', 'd', 'e'].map(ev)
  const lowIds = new Set(['b', 'd'])
  const isLow = (e: EventItem) => lowIds.has(e.id)
  it('folds the low ones even under the cap, and counts them', () => {
    const r = capDay(list, Infinity, () => false, isLow)
    expect(r.shown.map((e) => e.id)).toEqual(['a', 'c', 'e'])
    expect(r.hidden).toBe(2)
    expect(r.low).toBe(2)
  })
  it('low ones do not use up a place under the cap', () => {
    const r = capDay(list, 2, () => false, isLow)
    expect(r.shown.map((e) => e.id)).toEqual(['a', 'c'])
    expect(r.hidden).toBe(3)
    expect(r.low).toBe(2)
  })
  it('kept events never fold', () => {
    const r = capDay(list, Infinity, (e) => e.id === 'b', isLow)
    expect(r.shown.map((e) => e.id)).toEqual(['a', 'b', 'c', 'e'])
    expect(r.low).toBe(1)
  })
  it('without isLow nothing is low', () => {
    expect(capDay(list, 3, () => false).low).toBe(0)
  })
})
