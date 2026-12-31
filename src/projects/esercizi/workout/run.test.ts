import { describe, expect, it } from 'vitest'
import type { WorkoutRun, WorkoutRunItem } from '../../../lib/db'
import {
  advance,
  AWAY_MS,
  editItem,
  finish,
  pause,
  reopen,
  resume,
  sessionOf,
  skip,
  startRun,
  stepsOf,
  timeLeft,
  wake,
} from './run'

const item = (over: Partial<WorkoutRunItem>): WorkoutRunItem => ({
  id: 'squat',
  name: 'Squat',
  unit: 'reps',
  sides: 1,
  per: '',
  pace: 3,
  rest: 60,
  warmup: false,
  amounts: [10, 10],
  load: '',
  ...over,
})
const HELD = item({ id: 'plank-laterale', unit: 'seconds', sides: 2, amounts: [20], rest: 0 })
// 0 change, 1 work, 2 rest, 3 work | 4 change, 5 side 1, 6 switch, 7 side 2
const start = (at = 0) =>
  startRun({ title: 'A', workout: 'A', setId: null, minutes: 10, items: [item({}), HELD] }, 'sid', at)
const through = (run: WorkoutRun, steps: number, now = 1000) =>
  Array.from({ length: steps }).reduce<WorkoutRun>((r) => advance(r, r.step, now), run)

describe('guided workout', () => {
  it('goes through changes, sets, pauses and sides, and writes each set once', () => {
    const run = start()
    expect(stepsOf(run.items).map((s) => s.kind)).toEqual([
      'change',
      'work',
      'rest',
      'work',
      'change',
      'work',
      'switch',
      'work',
    ])
    expect(run.stepEndsAt).toBe(15_000)
    const work = through(run, 1)
    expect(work.stepEndsAt, 'repetitions wait for a tap').toBeNull()
    expect(through(run, 6).done[1]?.sets, 'one side is not a set').toEqual([])
    const end = through(run, 8, 2000)
    expect(end.done.map((d) => d.sets.length)).toEqual([2, 1])
    expect(end.finishedAt).toBe(2000)
  })

  it('the same end arriving twice moves on once', () => {
    const once = advance(start(), 0, 15_000)
    expect(advance(once, 0, 15_000).step).toBe(1)
  })

  it.each([
    ['a set not done is not written, and its pause comes', 1, false, 2],
    ['a pause', 2, false, 3],
    ['both sides of a held exercise', 5, false, 8],
    ['the whole exercise', 1, true, 4],
    ['the last exercise', 5, true, 8],
  ])('skips %s', (_, at, whole, to) => {
    const run = through(start(), at)
    const next = skip(run, 2000, whole)
    expect(next.step).toBe(to)
    expect(next.done).toEqual(run.done)
    expect(next.finishedAt).toBe(to === 8 ? 2000 : null)
  })

  it('a pause stops both the step and the total', () => {
    const paused = pause(start(), 5000)
    expect(timeLeft(paused, 99_000)).toBe(595_000)
    const again = resume(paused, 65_000)
    expect(again.stepEndsAt).toBe(75_000)
    expect(timeLeft(again, 66_000)).toBe(594_000)
  })

  it.each([
    ['a short lock: time went on', AWAY_MS, null, 600_000 - AWAY_MS],
    ['closed for long: paused where it was', AWAY_MS + 1, 0, 600_000],
  ])('%s', (_, away, pausedAt, left) => {
    const back = wake(start(), away)
    expect(back.pausedAt).toBe(pausedAt)
    expect(timeLeft(back, away)).toBe(left)
  })

  it('stopped by mistake, it goes on in pause from the same step', () => {
    const run = reopen(finish(through(start(), 2, 5000), 9000))
    expect(run).toMatchObject({ step: 2, pausedAt: 9000, finishedAt: null })
    expect(resume(run, 20_000).stepEndsAt).toBe(80_000)
    expect(timeLeft(run, 99_000)).toBe(591_000)
    const over = through(start(), 8)
    expect(reopen(over), 'nothing left to do').toBe(over)
  })

  it('stopping keeps what was done, with changed amounts and loads from there on', () => {
    let run = through(start(), 2)
    run = editItem(run, 0, { set: 1, amount: 12 })
    run = editItem(run, 0, { load: 'kg:12' })
    const s = sessionOf(finish(through(run, 2), 60_000), 61_000)
    expect(s).toMatchObject({ id: 'sid', minutes: 1, workout: 'A', endedAt: 1000 + 59_000 })
    expect(s?.entries).toHaveLength(1)
    expect(s?.entries[0]?.sets).toEqual([
      { amount: 10, load: '' },
      { amount: 12, load: 'kg:12' },
    ])
    expect(sessionOf(finish(start(), 5000), 5000), 'nothing done').toBeNull()
  })
})
