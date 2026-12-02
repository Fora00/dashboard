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
  avoid,
  slips: 0,
  hit: null,
})

describe('weekGlance', () => {
  it('has nothing without focus and habits', () => {
    expect(weekGlance(null, [])).toEqual({ focus: null, habits: null })
    expect(weekGlance({ done: 0, total: 0 }, [])).toEqual({ focus: null, habits: null })
  })

  it('passes the focus through', () => {
    expect(weekGlance({ done: 1, total: 3 }, []).focus).toEqual({ done: 1, total: 3 })
  })

  it("sums habit days, capping each habit at its target and leaving don't habits out", () => {
    expect(weekGlance(null, [habit(2, 3), habit(9, 7), habit(1, 7, true)]).habits).toEqual({ done: 9, expected: 10 })
  })

  it("has no habit count with only don't habits", () => {
    expect(weekGlance(null, [habit(0, 7, true)]).habits).toBeNull()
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
  it('folds rules and playbook by default', () => {
    const s = sanitizeSections(null)
    expect(s.rules).toBe(false)
    expect(s.playbook).toBe(false)
    expect(s.focus).toBe(true)
  })

  it('drops the playbook/rules choice stored before LF2, keeps it after', () => {
    expect(sanitizeSections({ playbook: true, rules: true, focus: false })).toMatchObject({
      playbook: false,
      rules: false,
      focus: false,
    })
    expect(sanitizeSections({ v: 2, playbook: true, rules: true })).toMatchObject({ playbook: true, rules: true })
  })
})
