import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck } from '../../lib/db'
import { MAX_LEVEL_UNIT_LENGTH, MAX_LEVEL_VALUE, cleanLevelTarget, cleanLevelValue } from '../../lib/habitCaps'
import {
  dayLevelLine,
  habitLevels,
  isDoneState,
  levelOfState,
  levelsBreakdown,
  levelText,
  stateOfLevel,
} from './habitLevels'
import { habitDaysMaps, habitDayStates } from './habitDayStates'
import { habitStats } from './habitStats'
import { buildRecap, recapPeriod } from './habitRecapData'
import { buildLifeboard, winsOn } from './lifeboardData'
import { deriveHabitDays } from './habitDaysData'
import { newForm, parseLevelInput, toForm, withLevels } from './habitFormDefaults'
import { toLifeHabit, weekHabitLine, monthHabitLine, habitsForJson } from '../life/model/habits'

// HB1 levels: Minimo (◐) / Pieno (●) / Over (★). Made-up habits only.

const habit = (extra: Partial<Habit> = {}): Habit => ({
  id: 'h',
  name: 'Corsa',
  emoji: '🏃',
  createdAt: new Date('2026-11-01T12:00:00').getTime(),
  ...extra,
})
const check = (day: string, extra: Partial<HabitCheck> = {}): HabitCheck => ({
  id: day,
  habitId: 'h',
  day,
  createdAt: 1,
  ...extra,
})
const levelled = (extra: Partial<Habit> = {}) =>
  habit({ minimo: { value: 10, unit: 'min' }, pieno: { value: 30, unit: 'min' }, ...extra })

describe('levels of a habit (back-compat: derive, never rewrite)', () => {
  it('an old habit with only the floor text reads as Minimo { text } with no value', () => {
    expect(habitLevels(habit({ floor: 'scarpe ai piedi', normal: 'giro del parco' }))).toEqual({
      minimo: { text: 'scarpe ai piedi' },
      pieno: { text: 'giro del parco' },
    })
    expect(habitLevels(habit())).toEqual({ minimo: null, pieno: null })
  })

  it('joins the measure and the words', () => {
    expect(habitLevels(levelled({ floor: 'scarpe ai piedi' })).minimo).toEqual({
      value: 10,
      unit: 'min',
      text: 'scarpe ai piedi',
    })
  })

  it('maps states and levels both ways', () => {
    expect(levelOfState('floor')).toBe('minimo')
    expect(levelOfState('done')).toBe('pieno')
    expect(levelOfState('over')).toBe('over')
    expect(levelOfState('skip')).toBeNull()
    expect(stateOfLevel('minimo')).toBe('floor')
    expect(stateOfLevel('pieno')).toBe('done')
    expect(stateOfLevel('over')).toBe('over')
    expect(['done', 'floor', 'over', 'skip', 'fail', undefined].map(isDoneState)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ])
  })
})

describe('export strings: level + value, never just ◐', () => {
  it('names the level with its value', () => {
    const h = levelled()
    expect(dayLevelLine(h, 'over', 45)).toBe('Corsa = Over (45 min)')
    expect(levelText(h, 'over')).toBe('Over (> 30 min)')
    expect(levelText(h, 'done')).toBe('Pieno (30 min)')
    expect(levelText(h, 'floor')).toBe('Minimo (10 min)')
    expect(levelText(habit({ name: 'Lettura', minimo: { value: 10, unit: 'pagine' } }), 'floor')).toBe(
      'Minimo (10 pagine)',
    )
    expect(levelText(h, 'over', 1.5)).toBe('Over (1.5 min)')
    expect(levelText(h, 'skip')).toBeNull()
    expect(dayLevelLine(h, 'fail')).toBeNull()
  })

  it('falls back to the words, then to the bare label', () => {
    expect(levelText(habit({ floor: 'scarpe ai piedi' }), 'floor')).toBe('Minimo (scarpe ai piedi)')
    expect(levelText(habit(), 'floor')).toBe('Minimo')
    expect(levelText(habit(), 'done')).toBe('Pieno')
    expect(levelText(habit(), 'over')).toBe('Over')
    expect(levelText(habit(), 'over', 3)).toBe('Over (3)')
  })

  it('"don\'t" habits keep their meaning: within the limit, kept', () => {
    const h = habit({ direction: 'avoid', floor: 'un caffè', minimo: { value: 1, unit: 'caffè' } })
    expect(levelText(h, 'floor')).toBe('Nel limite (1 caffè)')
    expect(levelText(h, 'done')).toBe('Tenuto')
  })

  it('groups a period by level', () => {
    const h = levelled()
    expect(
      levelsBreakdown(h, [
        { state: 'over', amount: 45 },
        { state: 'done' },
        { state: 'floor' },
        { state: 'done' },
        { state: 'skip' },
        { state: 'over', amount: 45 },
        { state: 'over' },
      ]),
    ).toBe('Minimo (10 min) x1, Pieno (30 min) x2, Over (45 min) x2, Over (> 30 min) x1')
    expect(levelsBreakdown(h, [])).toBe('')
  })
})

describe('day states with Over', () => {
  it('Over is a done day with its amount; old floor checks stay Minimo; plain done is Pieno', () => {
    const d = habitDayStates(
      levelled(),
      [
        check('2026-11-02', { status: 'over', amount: 45 }),
        check('2026-11-03', { status: 'floor' }),
        check('2026-11-04'),
        check('2026-11-05', { status: 'over' }),
      ],
      new Set(),
      '2026-11-06',
    )
    expect([...d.states]).toEqual([
      ['2026-11-02', 'over'],
      ['2026-11-03', 'floor'],
      ['2026-11-04', 'done'],
      ['2026-11-05', 'over'],
    ])
    // A bare Over is one press past Pieno (HB6): 2 × 30 min.
    expect([...d.amounts]).toEqual([
      ['2026-11-02', 45],
      ['2026-11-05', 60],
    ])
  })

  it('a multi-tap Over keeps its taps (overshoot) and is done whatever the count', () => {
    const d = habitDayStates(
      habit({ perDay: 3 }),
      [check('2026-11-02', { status: 'over', count: 5 }), check('2026-11-03', { status: 'over' })],
      new Set(),
      '2026-11-04',
    )
    expect(d.states.get('2026-11-02')).toBe('over')
    expect(d.counts.get('2026-11-02')).toBe(5)
    expect(d.counts.get('2026-11-03')).toBe(3)
  })

  it('a "don\'t" habit has no Over: a stored one reads as kept', () => {
    const d = habitDayStates(
      habit({ direction: 'avoid' }),
      [check('2026-11-02', { status: 'over', amount: 3 })],
      new Set(['2026-11-02']),
      '2026-11-02',
    )
    expect(d.states.get('2026-11-02')).toBe('done')
    expect(d.amounts.size).toBe(0)
  })

  it('Over counts as done in streaks and is a bonus in over30', () => {
    const h = levelled({ createdAt: new Date('2026-11-01T12:00:00').getTime() })
    const { states } = habitDayStates(
      h,
      [
        check('2026-11-01'),
        check('2026-11-02', { status: 'over', amount: 50 }),
        check('2026-11-03', { status: 'floor' }),
        check('2026-11-04', { status: 'over' }),
      ],
      new Set(),
      '2026-11-04',
    )
    const s = habitStats(h, states, '2026-11-04')
    expect(s.streak).toBe(4)
    expect(s.done30).toBe(4)
    expect(s.floor30).toBe(1)
    expect(s.over30).toBe(2)
  })

  it('today counts as done on the Habits page and wins a box on the board', () => {
    const h = levelled()
    const data = deriveHabitDays([h], [check('2026-11-04', { status: 'over', amount: 45 })], '2026-11-04')
    expect(data.doneToday).toBe(1)
    expect(winsOn('over', undefined)).toBe(1)
    const board = buildLifeboard([h], data.boardData)
    expect(board.boxes).toEqual([{ day: '2026-11-04', habitId: 'h', n: 1, level: 'Over (45 min)' }])
  })
})

describe('recaps and the Life exports', () => {
  const h = levelled()
  const checks = [
    check('2026-11-02', { status: 'floor' }),
    check('2026-11-03'),
    check('2026-11-04', { status: 'over', amount: 45 }),
    check('2026-11-05', { status: 'skip' }),
  ]
  const maps = habitDaysMaps([h], checks, '2026-11-08')
  const [row] = buildRecap(
    [h],
    maps.states,
    maps.notes,
    recapPeriod('week', '2026-11-02'),
    '2026-11-08',
    maps.counts,
    maps.slips,
    undefined,
    maps.amounts,
  )

  it('counts Over as done, apart as a bonus, with the levels of the done days', () => {
    expect(row).toMatchObject({ done: 3, floor: 1, over: 1, skip: 1 })
    expect(row!.levels).toEqual([
      { day: '2026-11-02', state: 'floor' },
      { day: '2026-11-03', state: 'done' },
      { day: '2026-11-04', state: 'over', amount: 45 },
    ])
  })

  it('the week and month lines carry level + value', () => {
    const lh = toLifeHabit(row!)
    expect(lh.levelsText).toBe('Minimo (10 min) x1, Pieno (30 min) x1, Over (45 min) x1')
    expect(weekHabitLine(lh)).toContain(': 3 done (Minimo (10 min) x1, Pieno (30 min) x1, Over (45 min) x1), 1 rest')
    expect(monthHabitLine(lh)).toContain(': 3 done (Minimo (10 min) x1, Pieno (30 min) x1, Over (45 min) x1) of ')
    const [json] = habitsForJson([lh])
    expect(json).toMatchObject({
      done: 3,
      floor: 1,
      over: 1,
      minimo: { value: 10, unit: 'min' },
      pieno: { value: 30, unit: 'min' },
      levels: 'Minimo (10 min) x1, Pieno (30 min) x1, Over (45 min) x1',
    })
  })

  it('an old habit (words only, floor days) shows the words, never a bare ◐', () => {
    const old = habit({ floor: 'scarpe ai piedi' })
    const m = habitDaysMaps([old], [check('2026-11-02', { status: 'floor' }), check('2026-11-03')], '2026-11-08')
    const [r] = buildRecap([old], m.states, m.notes, recapPeriod('week', '2026-11-02'), '2026-11-08')
    const line = weekHabitLine(toLifeHabit(r!))
    expect(line).toContain('2 done (Minimo (scarpe ai piedi) x1, Pieno x1)')
    expect(line).not.toContain('◐')
  })
})

describe('validation caps', () => {
  it('a level value is > 0, rounded to 2 decimals, capped', () => {
    expect(cleanLevelValue(10.006)).toBe(10.01)
    expect(cleanLevelValue(0)).toBeUndefined()
    expect(cleanLevelValue(-3)).toBeUndefined()
    expect(cleanLevelValue(0.001)).toBeUndefined()
    expect(cleanLevelValue(Number.NaN)).toBeUndefined()
    expect(cleanLevelValue('10')).toBeUndefined()
    expect(cleanLevelValue(MAX_LEVEL_VALUE * 2)).toBe(MAX_LEVEL_VALUE)
  })

  it('a level is { value, unit }, unit trimmed and clipped (may be empty)', () => {
    expect(cleanLevelTarget({ value: 3, unit: ' km ' })).toEqual({ value: 3, unit: 'km' })
    expect(cleanLevelTarget({ value: 3 })).toEqual({ value: 3, unit: '' })
    expect(cleanLevelTarget({ value: 3, unit: 'x'.repeat(40) })?.unit).toHaveLength(MAX_LEVEL_UNIT_LENGTH)
    expect(cleanLevelTarget({ value: 0, unit: 'km' })).toBeUndefined()
    expect(cleanLevelTarget(null)).toBeUndefined()
    expect(cleanLevelTarget([3, 'km'])).toBeUndefined()
  })

  it('the form reads a typed level (comma decimals too) and round-trips a stored one', () => {
    expect(parseLevelInput('1,5', 'km')).toEqual({ value: 1.5, unit: 'km' })
    expect(parseLevelInput(' ', 'km')).toBeUndefined()
    expect(parseLevelInput('abc', 'km')).toBeUndefined()
    const v = withLevels({ ...newForm('2026-11-01', 'forever'), minimoValue: '10', minimoUnit: 'pagine' })
    expect(v.minimo).toEqual({ value: 10, unit: 'pagine' })
    expect(v.pieno).toBeUndefined()
    const f = toForm(levelled())
    expect([f.minimoValue, f.minimoUnit, f.pienoValue, f.pienoUnit]).toEqual(['10', 'min', '30', 'min'])
  })
})
