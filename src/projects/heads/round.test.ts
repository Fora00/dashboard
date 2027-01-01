import { describe, expect, it } from 'vitest'
import type { HeadsAnswer, HeadsCardState } from '../../lib/db'
import { addDays } from '../../lib/dates'
import { loadContent } from './content'
import { decide, DILEMMA_AGAIN_DAYS, pickRound, ROUND_CARDS } from './round'

const TODAY = '2027-01-01'
const content = await loadContent()

describe('Heads content', () => {
  it('follows the format, with a source opened on a real day for every text', () => {
    const all = [...content.cards, ...content.dilemmas]
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length)
    for (const c of content.cards) {
      expect(c.id.startsWith(`${c.head}-`), c.id).toBe(true)
      expect(c.headline.split(/\s+/).length, c.id).toBeLessThanOrEqual(10)
      expect([2, 3], c.id).toContain(c.body.length)
      expect(c.tryToday, c.id).not.toBe('')
      expect(c.year !== undefined, c.id).toBe(c.head === 'history')
    }
    for (const d of content.dilemmas) {
      expect([3, 4], d.id).toContain(d.choices.length)
      expect(new Set(d.choices.map((c) => c.id)).size, d.id).toBe(d.choices.length)
      for (const c of d.choices) expect(c.tradeOffs && c.secondOrder && c.model, `${d.id}/${c.id}`).toBeTruthy()
    }
    for (const x of all) {
      expect(x.sources.length, x.id).toBeGreaterThan(0)
      for (const s of x.sources) expect(s.url.startsWith('https://') && s.checked >= '2027-01-01', x.id).toBe(true)
    }
    const years = content.cards.flatMap((c) => c.year ?? [])
    expect(years).toEqual([...years].sort((a, b) => a - b))
  })
})

describe('the daily round', () => {
  it('runs dry without repeating a skipped card, every head taking its turn', () => {
    const states: HeadsCardState[] = []
    const answers: HeadsAnswer[] = []
    const seen: string[] = []
    for (let i = 0; i < 6; i++) {
      const day = addDays(TODAY, i)
      const r = pickRound(content, states, answers, day)
      if (i === 0) {
        expect(r.cards).toHaveLength(ROUND_CARDS)
        expect(new Set(r.cards.map((id) => id.split('-')[0])).size).toBe(3)
      }
      seen.push(...r.cards)
      for (const id of r.cards) states.push(decide(id, false, undefined, day, 0))
      if (r.dilemma) answers.push({ id: r.dilemma, dilemmaId: r.dilemma, choiceId: 'x', day, updatedAt: 0 })
    }
    expect(seen).toHaveLength(content.cards.length)
    expect(new Set(seen).size).toBe(seen.length)
    expect(new Set(answers.map((a) => a.dilemmaId)).size).toBe(content.dilemmas.length)
    expect(pickRound(content, states, answers, addDays(TODAY, 10))).toEqual({ cards: [], dilemma: null })
    expect(pickRound(content, states, answers, addDays(TODAY, DILEMMA_AGAIN_DAYS)).dilemma).toBe(
      content.dilemmas[0]!.id,
    )
  })

  it('brings kept cards back later and later, at most two while there are new ones', () => {
    const kept = content.cards.slice(0, 3).map((c) => decide(c.id, true, undefined, TODAY, 0))
    expect(kept[0]!.due).toBe(addDays(TODAY, 3))
    expect(pickRound(content, kept, [], TODAY).cards).not.toContain(kept[0]!.id)
    const r = pickRound(content, kept, [], kept[0]!.due)
    expect(r.cards.filter((id) => kept.some((k) => k.id === id))).toHaveLength(2)
    expect(decide(kept[0]!.id, true, kept[0], kept[0]!.due, 0).due).toBe(addDays(kept[0]!.due, 7))
  })
})
