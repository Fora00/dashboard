import { describe, expect, it } from 'vitest'
import type { WorkoutGoal } from '../../../lib/db'
import { exerciseById, EXERCISES } from '../exercises'
import { canDo, NO_GEAR, type Gear } from '../gear'
import type { Votes } from '../votes'
import { fitToday, GOALS, planItem, proposePlan, totalTime } from './build'
import { ADVANCED, HARDER, SLOTS, slotOf } from './catalog'
import { runItem, stepsOf, stepsSeconds } from './run'
import { itemTime } from './build'
import { nextDose } from './progress'

const HOME: Gear = { loops: ['lungo'], hardness: { lungo: ['leggero', 'medio'], corto: [] }, bells: [12, 16, 20] }
const SHORT: Gear = { loops: ['corto'], hardness: { lungo: [], corto: ['duro'] }, bells: [32] }
const ids = (w: { items: { id: string }[] }[]) => w.flatMap((x) => x.items.map((i) => i.id))

describe('catalogue', () => {
  it.each(EXERCISES.map((e) => e.id))('%s has one place', (id) => {
    const places = Object.values(SLOTS).filter((s) => s.includes(id)).length + (ADVANCED.has(id) ? 1 : 0)
    expect(places).toBe(1)
  })
  it('names only exercises of the library', () => {
    const named = [...Object.values(SLOTS).flat(), ...ADVANCED, ...Object.keys(HARDER), ...Object.values(HARDER).flat()]
    expect(named.filter((id) => !exerciseById(id))).toEqual([])
  })
})

const CASES = GOALS.flatMap(({ id: goal }) =>
  (
    [
      ['unknown gear', null],
      ['nothing', NO_GEAR],
      ['home', HOME],
      ['one hard short loop', SHORT],
    ] as const
  ).flatMap(([name, gear]) =>
    [1, 3, 5].flatMap((days) => [10, 15, 30, 45].map((minutes) => ({ goal, name, gear, days, minutes }))),
  ),
)

describe('proposePlan', () => {
  it.each(CASES)('$goal, $name, $days days, $minutes min', ({ goal, gear, days, minutes }) => {
    const votes: Votes = { 'gatto-mucca': 'down', piegamenti: 'down', 'swing-kettlebell': 'up' }
    const ctx = { gear, votes }
    const plan = proposePlan({ goal, days, minutes }, ctx)
    expect(plan.map((w) => w.key)).toEqual(days === 1 ? ['A'] : ['A', 'B'])
    for (const { items } of plan) {
      expect(items[0]?.warmup, 'warm-up first').toBe(true)
      expect(new Set(items.map((i) => i.id)).size, 'no repeats').toBe(items.length)
      for (const i of items) {
        const e = exerciseById(i.id)!
        expect(canDo(gear ?? NO_GEAR, e), `${i.id}: gear`).toBe(true)
        expect(ADVANCED.has(i.id), `${i.id}: advanced`).toBe(false)
        expect(votes[i.id], `${i.id}: discarded`).not.toBe('down')
      }
      const total = totalTime(items, ctx) / 60
      expect(total).toBeLessThanOrEqual(minutes)
      expect(total, 'the time is used').toBeGreaterThan(minutes * 0.75)
    }
  })

  it('takes a 👍 before the others, and different exercises in A and B', () => {
    const [a, b] = proposePlan({ goal: 'forza', days: 3, minutes: 30 }, { gear: null, votes: { 'squat-muro': 'up' } })
    expect(ids([a!])).toContain('squat-muro')
    expect(ids([a!])).not.toContain('squat')
    const work = (w: typeof a) => w!.items.filter((i) => !i.warmup).map((i) => i.id)
    expect(work(a).filter((id) => work(b).includes(id)).length).toBeLessThan(work(a).length / 2)
  })

  it('from 4 days on, no part of the body comes up in both workouts', () => {
    const [a, b] = proposePlan({ goal: 'forza', days: 4, minutes: 20 }, { gear: HOME, votes: {} })
    const parts = (w: typeof a) => w!.items.filter((i) => !i.warmup).map((i) => slotOf(i.id))
    expect(parts(a).filter((s) => parts(b).includes(s))).toEqual([])
  })
})

describe('fitToday', () => {
  const ctx = { gear: HOME, votes: {} }
  const choice = { goal: 'forza' as WorkoutGoal, days: 3, minutes: 30 }
  const planned = proposePlan(choice, ctx)[0]!.items
  it.each([10, 15, 20, 45])('%i minutes instead of 30', (minutes) => {
    const today = fitToday(choice, 'A', planned, minutes, ctx)
    expect(totalTime(today, ctx)).toBeLessThanOrEqual(minutes * 60)
    expect(today[0]?.warmup).toBe(true)
    const kept = today.filter((i) => planned.some((p) => p.id === i.id))
    // Shorter never adds; longer keeps everything.
    expect(kept.length).toBe(minutes < 30 ? today.length : planned.length)
  })
  it('the same minutes leave the plan as the person edited it', () => {
    const edited = [...planned, planItem(exerciseById('piegamenti-stretti')!)]
    expect(fitToday(choice, 'A', edited, 30, ctx)).toEqual(edited)
  })
})

it.each(EXERCISES.map((e) => e.id))('%s: the time counted is the time the guide takes', (id) => {
  const e = exerciseById(id)!
  const item = planItem(e)
  const next = nextDose(e, item.sets, null, undefined, HOME)
  expect(stepsSeconds(stepsOf([runItem(e, false, next)]))).toBe(itemTime(item, { gear: HOME, votes: {} }))
})
