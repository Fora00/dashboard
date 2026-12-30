import { describe, expect, it } from 'vitest'
import { DRAWN_MUSCLES } from './BodyMap'
import { EXERCISES, exerciseById, searchExercises } from './exercises'
import { ARM, BELL, bellBall, dist, FLOOR, jointOf, LEG, TORSO } from './skeleton'
import { EQUIPMENT, GROUPS, MUSCLES, type Pose } from './types'

const poses = EXERCISES.flatMap((e) =>
  e.positions.flatMap((p) => (p.pose.view === 'hand' ? [] : [{ at: `${e.id}: ${p.label}`, pose: p.pose as Pose }])),
)

describe('exercise data', () => {
  it('has unique kebab ids and filled fields', () => {
    const ids = EXERCISES.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const e of EXERCISES) {
      expect(e.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(EQUIPMENT).toContain(e.equipment)
      expect(e.groups.length).toBeGreaterThan(0)
      expect(e.primary.length, e.id).toBeGreaterThan(0)
      expect(e.positions.length, e.id).toBeGreaterThanOrEqual(2)
      expect(e.positions.length, e.id).toBeLessThanOrEqual(3)
      expect(e.steps.length, e.id).toBeGreaterThanOrEqual(3)
      expect(e.mistakes.length, e.id).toBeGreaterThan(0)
      expect(e.name && e.summary && e.dose && e.easier && e.harder && e.stop, e.id).toBeTruthy()
      expect(
        e.primary.filter((m) => e.secondary.includes(m)),
        e.id,
      ).toEqual([])
    }
  })
  it('a kettlebell exercise says the weight and shows the kettlebell in every drawing', () => {
    for (const e of EXERCISES) {
      const bell = e.equipment === 'kettlebell'
      expect(Boolean(e.weight), e.id).toBe(bell)
      for (const p of e.positions) expect(p.pose.view !== 'hand' && Boolean(p.pose.bells?.length), e.id).toBe(bell)
    }
  })
  it('every group has exercises and every muscle is on the outline', () => {
    for (const g of GROUPS) expect(searchExercises('', { group: g }).length, g).toBeGreaterThan(0)
    for (const m of MUSCLES) expect(DRAWN_MUSCLES.has(m), m).toBe(true)
  })
})

describe('drawings keep human proportions', () => {
  it.each(poses)('$at', ({ pose }) => {
    expect(Math.abs(dist(pose.shoulder, pose.hip) - TORSO)).toBeLessThan(1.5)
    for (const p of [pose.head, pose.shoulder, pose.hip, ...[...pose.arms, ...pose.legs].map((l) => l.end)]) {
      expect(p[0]).toBeGreaterThan(8)
      expect(p[0]).toBeLessThan(192)
      expect(p[1]).toBeGreaterThan(8)
      expect(p[1]).toBeLessThanOrEqual(FLOOR)
    }
    for (const b of pose.bells ?? []) {
      const [x, y] = bellBall(b)
      expect(x - BELL.r).toBeGreaterThan(0)
      expect(x + BELL.r).toBeLessThan(200)
      expect(y - BELL.r).toBeGreaterThan(0)
      expect(y + BELL.r, 'not under the floor').toBeLessThanOrEqual(FLOOR + 3)
      expect(
        pose.arms.some((a) => dist(a.end, b.at) < 7),
        'held by a hand',
      ).toBe(true)
    }
    // In reach: a limb longer than its bones would be drawn stretched.
    if (pose.view === 'side') {
      for (const a of pose.arms) expect(dist(pose.shoulder, a.end)).toBeLessThanOrEqual(ARM[0] + ARM[1] + 0.5)
      for (const l of pose.legs) {
        expect(dist(pose.hip, l.end)).toBeLessThanOrEqual(LEG[0] + LEG[1] + 0.5)
        expect(jointOf(pose.hip, l, LEG)[1], 'knee above the floor').toBeLessThanOrEqual(FLOOR + 1)
      }
    }
  })
})

describe('jointOf', () => {
  it('draws a limb almost at full reach straight', () => {
    expect(jointOf([0, 0], { end: [0, 36], bend: 'right' }, ARM)).toEqual([0, 18])
  })
  it('keeps both bones at their length and bends to the asked side', () => {
    const right = jointOf([0, 0], { end: [0, 30], bend: 'right' }, ARM)
    const left = jointOf([0, 0], { end: [0, 30], bend: 'left' }, ARM)
    expect(right[0]).toBeGreaterThan(0)
    expect(left[0]).toBeLessThan(0)
    expect(dist([0, 0], right)).toBeCloseTo(19)
    expect(dist(right, [0, 30])).toBeCloseTo(19)
  })
})

describe('searchExercises', () => {
  it('finds by name and muscle, accents ignored', () => {
    expect(searchExercises('gatto').map((e) => e.id)).toEqual(['gatto-mucca'])
    expect(searchExercises('estensori').map((e) => e.id)).toContain('apertura-dita-elastico')
    expect(searchExercises('zzz')).toEqual([])
  })
  it('filters by equipment and puts main muscles first', () => {
    expect(searchExercises('', { equipment: 'elastico' }).every((e) => e.equipment === 'elastico')).toBe(true)
    const list = searchExercises('', { muscle: 'trapezio' })
    expect(list[0]?.primary).toContain('trapezio')
  })
  it('exerciseById', () => {
    expect(exerciseById('piegamenti')?.name).toBe('Piegamenti sulle braccia')
    expect(exerciseById('nope')).toBeUndefined()
  })
})
