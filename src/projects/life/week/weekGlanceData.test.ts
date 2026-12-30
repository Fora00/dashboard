import { describe, expect, it } from 'vitest'
import type { HabitWeekRow } from './liveHabitRatios'
import { weekGlance } from './weekGlanceData'
import { sanitizeSections, sundayDefaultOpen } from './useSections'

const habit = (done: number, target: number, avoid = false): HabitWeekRow => ({
  id: `${done}-${target}-${avoid}`,
  emoji: '•',
  name: 'h',
  done,
  target,
  expected: target,
  avoid,
  slips: 0,
  hit: null,
})

describe('weekGlance', () => {
  it("sums habit days, capping each habit at its target and leaving don't habits out", () => {
    expect(weekGlance(null, [habit(2, 3), habit(9, 7), habit(1, 7, true)]).habits).toEqual({ done: 9, expected: 10 })
  })
})

describe('sundayDefaultOpen', () => {
  it('opens on Sunday only, not on Saturday', () => {
    expect(sundayDefaultOpen(0, 0, 3)).toBe(true)
    expect(sundayDefaultOpen(6, 0, 3)).toBe(false)
    expect(sundayDefaultOpen(3, 0, 3)).toBe(false)
  })

  it('stays open any day while partly answered', () => {
    expect(sundayDefaultOpen(2, 1, 3)).toBe(true)
    expect(sundayDefaultOpen(2, 3, 3)).toBe(false)
    expect(sundayDefaultOpen(2, 0, 0)).toBe(false)
  })
})

describe('sanitizeSections', () => {
  it('drops the choices stored before UR1, keeps them after', () => {
    expect(sanitizeSections({ v: 2, things: true, focus: false })).toMatchObject({ things: false, focus: true })
    expect(sanitizeSections({ v: 3, things: true, focus: false })).toMatchObject({ things: true, focus: false })
  })
})
