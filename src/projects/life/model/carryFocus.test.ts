import { describe, expect, it } from 'vitest'
import type { LifeEntry } from '../../../lib/db'
import { focusToCarry } from './carryFocus'

const WEEK = '2026-12-21'
const mark = (ref: string, value: object, week = WEEK) =>
  ({ id: `${week}:focus:${ref}`, week, kind: 'focus', ref, day: week, value, createdAt: 1, updatedAt: 1 }) as LifeEntry
const plan = {
  week: WEEK,
  focus: ['a', 'b', 'c', 'd'].map((id) => ({ id, title: `Line ${id}` })),
}

describe('focusToCarry', () => {
  it('leaves out ticked and cancelled lines, and those already in the new week', () => {
    const entries = [mark('a', { done: true }), mark('b', { done: false, cancelled: true }), mark('c', { done: false })]
    expect(focusToCarry(plan, entries, [{ title: ' line D ' }]).map((f) => f.id)).toEqual(['c'])
  })

  it('a tick of another week with the same ref does not count', () => {
    expect(focusToCarry(plan, [mark('a', { done: true }, '2026-12-14')], [])).toHaveLength(4)
  })
})
