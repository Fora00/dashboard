import { describe, expect, it } from 'vitest'
import type { LifeHabit } from './habits.ts'
import type { MonthHabitWeek } from './month.ts'
import { monthProposals, proposalsMarkdown } from './monthProposals.ts'

const h = (over: Partial<LifeHabit> = {}): LifeHabit => ({
  id: 'read',
  emoji: '📖',
  name: 'Leggere',
  avoid: false,
  done: 3,
  floor: 0,
  skip: 0,
  fail: 0,
  empty: 4,
  expected: 4,
  hit: false,
  graceUsed: 0,
  extra: 0,
  reasons: {},
  ...over,
})
const wk = (week: string, x: Partial<LifeHabit>, partial = false): MonthHabitWeek => ({ week, partial, habits: [h(x)] })
const MONTH = h({ done: 14, expected: 16 })

describe('monthProposals', () => {
  it('up when the target was hit every complete week', () => {
    const [p] = monthProposals(
      [MONTH],
      [wk('2026-11-02', { hit: true }), wk('2026-11-09', { hit: true }), wk('2026-11-30', { hit: false }, true)],
    )
    expect(p!.verdict).toBe('sali')
    expect(p!.hint).toBe(false)
    expect(p!.why).toBe('obiettivo centrato 2 di 2 settimane · 14/16 nel mese')
  })
  it('down when most weeks missed, stay when about half', () => {
    const miss = monthProposals(
      [MONTH],
      [wk('2026-11-02', { hit: false }), wk('2026-11-09', { hit: false }), wk('2026-11-16', { hit: true })],
    )
    expect(miss[0]!.verdict).toBe('scendi')
    const half = monthProposals([MONTH], [wk('2026-11-02', { hit: false }), wk('2026-11-09', { hit: true })])
    expect(half[0]!.verdict).toBe('resta')
  })
  it('close when nothing was logged in the last two complete weeks', () => {
    const none = { done: 0, fail: 0, skip: 0, empty: 7, hit: false }
    const [p] = monthProposals(
      [MONTH],
      [wk('2026-11-02', { hit: true }), wk('2026-11-16', none), wk('2026-11-23', none)],
    )
    expect(p!.verdict).toBe('chiudi')
    expect(p!.why).toMatch(/2026-W47, 2026-W48/)
  })
  it('only a hint below two judged weeks, and compares with last month', () => {
    const [p] = monthProposals([MONTH], [wk('2026-11-02', { hit: true })], [h({ done: 9, expected: 16 })])
    expect(p!.hint).toBe(true)
    expect(p!.why).toMatch(/\(mese prima 9\/16\)$/)
  })
  it('counts slips for a "don\'t" habit', () => {
    const [p] = monthProposals([h({ avoid: true, fail: 5 })], [wk('2026-11-02', { avoid: true, hit: true })])
    expect(p!.why).toMatch(/5 sgarri nel mese/)
  })
})

describe('monthProposals, early in the month', () => {
  it('says there is no complete week yet instead of "0 di 0"', () => {
    const [p] = monthProposals([MONTH], [wk('2026-12-07', { hit: null }, true)])
    expect(p!.verdict).toBe('resta')
    expect(p!.why).toMatch(/^nessuna settimana completa ancora · 14\/16 nel mese$/)
  })
})

describe('proposalsMarkdown', () => {
  it('writes one line per habit, and nothing when empty', () => {
    expect(proposalsMarkdown([])).toBe('')
    const md = proposalsMarkdown(monthProposals([MONTH], [wk('2026-11-02', { hit: true })]))
    expect(md).toMatch(/^## Draft proposals/)
    expect(md).toMatch(/- 📖 Leggere: salire \(indizio\); obiettivo centrato 1 di 1/)
  })
})
