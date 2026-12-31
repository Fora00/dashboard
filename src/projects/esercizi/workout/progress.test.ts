import { describe, expect, it } from 'vitest'
import type { WorkoutEffort, WorkoutLoad, WorkoutSession } from '../../../lib/db'
import { exerciseById } from '../exercises'
import type { Gear } from '../gear'
import { startLoad, stepLoad } from './load'
import { growth, lastTime, nextDose, suggest } from './progress'

const DAY = 86_400_000
const NOW = new Date(2026, 11, 31, 12).getTime()
const HOME: Gear = { loops: ['lungo'], hardness: { lungo: ['leggero', 'duro'], corto: [] }, bells: [8, 12, 16] }

const session = (
  id: string,
  amounts: number[],
  {
    load = '',
    effort = null,
    days = 2,
    workout = 'A',
  }: { load?: WorkoutLoad; effort?: WorkoutEffort | null; days?: number; workout?: 'A' | null } = {},
): WorkoutSession => ({
  id: `s-${id}-${days}`,
  day: '2026-12-01',
  title: 'Prova',
  workout,
  setId: null,
  minutes: 10,
  startedAt: NOW - days * DAY,
  endedAt: NOW - days * DAY,
  entries: [
    {
      id,
      name: 'Nome salvato',
      unit: 'reps',
      per: '',
      warmup: false,
      sets: amounts.map((amount) => ({ amount, load })),
      effort,
    },
  ],
  updatedAt: 1,
})

describe('suggest', () => {
  // goblet squat 8-12, plank 20-40 s, piegamenti 6-12, squat 10-15.
  it.each<[string, string, number[], Parameters<typeof session>[2], unknown]>([
    ['more repetitions first', 'goblet-squat', [8, 8, 8], { load: 'kg:12' }, ['up', { amount: 9, load: 'kg:12' }]],
    [
      'twice as many when it was easy',
      'goblet-squat',
      [8, 8, 8],
      { load: 'kg:12', effort: 'easy' },
      ['up', { amount: 10, load: 'kg:12' }],
    ],
    ['two at a time in a wide range', 'piegamenti', [6, 6], {}, ['up', { amount: 8, load: '' }]],
    ['never past the range', 'piegamenti', [11, 11], {}, ['up', { amount: 12, load: '' }]],
    ['seconds by 5', 'plank', [20, 20], {}, ['up', { amount: 25, load: '' }]],
    ['uneven sets: the same again', 'goblet-squat', [10, 9, 8], { load: 'kg:12' }, null],
    ['one set only says nothing', 'goblet-squat', [12], { load: 'kg:12' }, null],
    [
      'then the next weight one has',
      'goblet-squat',
      [12, 12, 12],
      { load: 'kg:12' },
      ['up', { amount: 8, load: 'kg:16' }],
    ],
    [
      'then the next band one has',
      'rematore-elastico',
      [15, 15],
      { load: 'lungo:leggero' },
      ['up', { amount: 10, load: 'lungo:duro' }],
    ],
    ['then the harder exercise named', 'squat', [15, 15], {}, ['up', { swap: 'goblet-squat' }]],
    ['or only advice', 'goblet-squat', [12, 12], { load: 'kg:16' }, ['up', undefined]],
    [
      'too hard: fewer',
      'goblet-squat',
      [12, 12],
      { load: 'kg:12', effort: 'hard' },
      ['down', { amount: 10, load: 'kg:12' }],
    ],
    [
      'too hard at the bottom: lighter',
      'goblet-squat',
      [8, 8],
      { load: 'kg:12', effort: 'hard' },
      ['down', { amount: 8, load: 'kg:8' }],
    ],
    ['below the range: lighter', 'goblet-squat', [8, 5], { load: 'kg:16' }, ['down', { amount: 8, load: 'kg:12' }]],
    [
      'too hard, nothing lighter: advice',
      'goblet-squat',
      [8, 8],
      { load: 'kg:8', effort: 'hard' },
      ['down', undefined],
    ],
    [
      '13 days are not a break',
      'goblet-squat',
      [10, 10],
      { load: 'kg:12', days: 13 },
      ['up', { amount: 11, load: 'kg:12' }],
    ],
    [
      '14 days: bottom of the range',
      'goblet-squat',
      [10, 10],
      { load: 'kg:12', days: 14 },
      ['down', { amount: 8, load: 'kg:12' }],
    ],
    [
      '28 days: lighter too',
      'goblet-squat',
      [10, 10],
      { load: 'kg:12', days: 28 },
      ['down', { amount: 8, load: 'kg:8' }],
    ],
    ['after a break, already at the bottom', 'piegamenti', [6, 6], { days: 40 }, null],
    ['a stretch stops at the top', 'affondo-flessori', [45, 45], {}, null],
    ['a recommended set does not count', 'squat', [15, 15], { workout: null }, null],
  ])('%s', (_, id, amounts, options, expected) => {
    const last = lastTime([session(id, amounts, options)], id)
    const s = suggest(exerciseById(id)!, last, { gear: HOME, votes: {}, now: NOW })
    expect(s && [s.kind, s.change]).toEqual(expected)
  })

  it('never leads to a discarded exercise or one without its equipment', () => {
    const last = lastTime([session('squat', [15, 15])], 'squat')
    const to = (gear: Gear | null, votes: Record<string, 'down'>) =>
      suggest(exerciseById('squat')!, last, { gear, votes, now: NOW })?.change
    expect(to(null, {})).toEqual({ swap: 'squat-bulgaro' })
    expect(to(null, { 'squat-bulgaro': 'down' })).toBeUndefined()
  })
})

describe('nextDose', () => {
  const goblet = exerciseById('goblet-squat')!
  const done = lastTime([session('goblet-squat', [10, 9], { load: 'kg:12' })], 'goblet-squat')
  it.each([
    ['the first time: the bottom of the range', null, undefined, { amounts: [8, 8, 8], load: 'kg:12', from: 'start' }],
    ['then as last time, set by set', done, undefined, { amounts: [10, 9, 9], load: 'kg:12', from: 'last' }],
    [
      'an accepted change wins',
      done,
      { amount: 11, load: 'kg:16', at: NOW },
      { amounts: [11, 11, 11], load: 'kg:16', from: 'chosen' },
    ],
    [
      'until the exercise is done again',
      done,
      { amount: 11, load: 'kg:16', at: NOW - 3 * DAY },
      { amounts: [10, 9, 9], load: 'kg:12', from: 'last' },
    ],
  ] as const)('%s', (_, last, adjust, expected) => {
    expect(nextDose(goblet, 3, last, adjust, HOME)).toEqual(expected)
  })
  it('a weight one no longer has becomes the nearest lighter one', () => {
    expect(nextDose(goblet, 1, done, undefined, { ...HOME, bells: [8, 16] }).load).toBe('kg:8')
  })
})

describe('loads', () => {
  it.each([
    ['goblet-squat', [16, 20], null],
    ['goblet-squat', [8, 10, 16], 'kg:10'],
    ['halo-kettlebell', [8, 16], 'kg:8'],
  ] as const)('%s with %j starts at %s', (id, bells, expected) => {
    expect(startLoad(exerciseById(id)!, { ...HOME, bells: [...bells] })).toBe(expected)
  })
  it('stays under the heaviest advised', () => {
    expect(stepLoad(exerciseById('halo-kettlebell')!, HOME, 'kg:12', 1)).toBeNull()
  })
})

it('keeps the log of an exercise that left the library, by its stored name', () => {
  expect(growth([session('non-esiste-piu', [10])])).toMatchObject([{ name: 'Nome salvato', times: [{}] }])
})
