import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CARDS, CARD_COUNT, yesNoAnswer } from './cards'
import { MAX_CARDS, SPREADS, cardFrequency, drawCards, spreadById } from './spreads'

/** A small deterministic generator (mulberry32) for repeatable draws. */
function seeded(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('cards', () => {
  it('are the 22 Major Arcana, ids 0..21 in order, each fully written, each with its image', () => {
    expect(CARD_COUNT).toBe(22)
    CARDS.forEach((c, i) => {
      expect(c.id).toBe(i)
      expect(c.name.trim()).not.toBe('')
      expect(c.upright.length).toBeGreaterThan(40)
      expect(c.reversed.length).toBeGreaterThan(40)
      expect(c.keywords.length).toBeGreaterThan(0)
      expect(existsSync(join('public', 'tarocchi', `${String(i).padStart(2, '0')}.webp`))).toBe(true)
    })
    expect(new Set(CARDS.map((c) => c.name)).size).toBe(22)
  })

  it('reversed weakens a yes/no answer by one step', () => {
    const yes = CARDS.find((c) => c.yesNo === 'sì')!
    const maybe = CARDS.find((c) => c.yesNo === 'forse')!
    const no = CARDS.find((c) => c.yesNo === 'no')!
    expect(yesNoAnswer(yes, false)).toBe('sì')
    expect(yesNoAnswer(yes, true)).toBe('forse')
    expect(yesNoAnswer(maybe, true)).toBe('no')
    expect(yesNoAnswer(no, true)).toBe('no')
  })
})

describe('spreads', () => {
  it('fit the server cap; an unknown id falls back to one card', () => {
    for (const s of SPREADS) expect(s.positions.length).toBeLessThanOrEqual(MAX_CARDS)
    expect(spreadById('nope').id).toBe('one')
  })

  it('deal distinct cards, one per position, with an orientation each', () => {
    const rnd = seeded(42)
    for (const s of SPREADS) {
      for (let k = 0; k < 50; k++) {
        const d = drawCards(s, rnd)
        expect(d.cards).toHaveLength(s.positions.length)
        expect(d.reversed).toHaveLength(s.positions.length)
        expect(new Set(d.cards).size).toBe(d.cards.length)
        for (const c of d.cards) expect(c >= 0 && c < 22).toBe(true)
      }
    }
  })

  it('are roughly uniform: every card can come out, about half reversed', () => {
    const rnd = seeded(7)
    const seen = new Map<number, number>()
    let reversed = 0
    const n = 4400
    for (let k = 0; k < n; k++) {
      const d = drawCards(spreadById('one'), rnd)
      seen.set(d.cards[0]!, (seen.get(d.cards[0]!) ?? 0) + 1)
      if (d.reversed[0]) reversed++
    }
    expect(seen.size).toBe(22)
    for (const count of seen.values()) expect(count).toBeGreaterThan(130) // expected 200
    expect(reversed / n).toBeGreaterThan(0.45)
    expect(reversed / n).toBeLessThan(0.55)
  })

  it('counts card frequency, most frequent first, ties by card order', () => {
    expect(cardFrequency([{ cards: [3, 1] }, { cards: [1, 5] }, { cards: [5] }])).toEqual([
      { card: 1, count: 2 },
      { card: 5, count: 2 },
      { card: 3, count: 1 },
    ])
  })
})
