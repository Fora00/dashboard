import { describe, expect, it } from 'vitest'
import '../../test/fakeDb'
import type { Habit, HabitCheck, HabitDayState } from '../../lib/db'
import { MAX_LEVEL_UNIT_LENGTH, MAX_LEVEL_VALUE, cleanLevelTarget, cleanLevelValue } from '../../lib/habitCaps'
import { toLifeHabit, weekHabitLine, weekHabitTotal, monthHabitLine, habitsForJson } from '../life/model/habits'
import { chipLabel, chipText, plainWeekChip } from './habitCalendarData'
import { habitDaysMaps, habitDayStates } from './habitDayStates'
import { levelsProblem, newForm, parseLevelInput, toForm, withLevels } from './habitFormDefaults'
import { dayLevelOfState, levelOptions, weekProgress } from './habitLevelOptions'
import {
  dayLevelLine,
  habitLevelKind,
  habitLevels,
  isDoneState,
  levelDetail,
  levelOfState,
  levelText,
  levelsBreakdown,
  minimoDays,
  minimoPct,
  minimoTaps,
  overUnit,
  daysCountText,
  stateOfLevel,
  weekDayWeight,
  weekMinimoText,
} from './habitLevels'
import { measuredAtMinimo, measuredHit } from './habitMeasure'
import { overPctOf } from './habitMoney'
import { buildLifeboard, winsOn } from './lifeboardData'
import { deriveHabitDays } from './habitDaysData'
import { buildRecap, recapPeriod } from './habitRecapData'
import { habitStats, weekStat } from './habitStats'
import { parseHabitsPlanJson, showValue } from './habitsPlan'

// HB1 levels: Minimo / Pieno / Over; HB1c the Minimo depends on the kind of habit. Made-up habits only.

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
const states = (o: Record<string, HabitDayState>) => new Map(Object.entries(o))
const NOW = '2026-12-02'
const week = recapPeriod('week', '2026-11-23')
const recapOf = (h: Habit, st: Map<string, HabitDayState>) =>
  buildRecap([h], new Map([['h', st]]), new Map(), week, NOW)[0]!

const water = habit({ name: 'Acqua', perDay: 3, minimo: { value: 1, unit: 'tocchi', scope: 'taps' } })
const climb = habit({
  name: 'Arrampicata',
  emoji: '🧗',
  target: 3,
  minimo: { value: 1, unit: 'giorni', scope: 'week' },
})
const gym = habit({
  name: 'Palestra',
  emoji: '🧗',
  perDay: 3,
  target: 4,
  minimo: { value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 },
})

describe('levels of a habit (back-compat: derive, never rewrite)', () => {
  it('an old habit with only the floor text reads as Minimo { text } with no value', () => {
    expect(habitLevels(habit({ floor: 'scarpe ai piedi', normal: 'giro del parco' }))).toEqual({
      minimo: { text: 'scarpe ai piedi' },
      pieno: { text: 'giro del parco' },
    })
    expect(habitLevels(habit())).toEqual({ minimo: null, pieno: null })
    expect(habitLevels(levelled({ floor: 'scarpe ai piedi' })).minimo).toEqual({
      value: 10,
      unit: 'min',
      text: 'scarpe ai piedi',
    })
  })

  it('maps states and levels both ways', () => {
    expect(['floor', 'done', 'over', 'skip'].map((s) => levelOfState(s as HabitDayState))).toEqual([
      'minimo',
      'pieno',
      'over',
      null,
    ])
    expect(['minimo', 'pieno', 'over'].map((l) => stateOfLevel(l as 'minimo'))).toEqual(['floor', 'done', 'over'])
    expect(['done', 'floor', 'over', 'skip', 'fail', undefined].map(isDoneState)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ])
    expect(['floor', 'done', 'over', 'skip', null].map((s) => dayLevelOfState(s as HabitDayState))).toEqual([
      'minimo',
      'pieno',
      'over',
      'skip',
      null,
    ])
  })
})

describe('habitLevelKind', () => {
  it.each([
    [{ measure: 'meal-diary', target: 3 }, 'count'],
    [{ measure: 'app-limits', direction: 'avoid' }, 'apps'],
    [{ measure: 'money', direction: 'avoid' }, 'money'],
    [{ direction: 'avoid' }, 'slips-week'],
    [{ direction: 'avoid', graceScope: 'day', grace: 0 }, 'slips-day'],
    [{ direction: 'avoid', grace: 2 }, 'slips-week'],
    [{ direction: 'avoid', minimo: { value: 1, unit: 'caffè' } }, 'amount'],
    // Old rows: a weekly grace wins over a quantity limit typed in HB1.
    [{ direction: 'avoid', grace: 1, minimo: { value: 1, unit: 'caffè' } }, 'slips-week'],
    [{ perDay: 3 }, 'taps'],
    [{ perDay: 2, target: 3 }, 'taps-week'],
    [{ target: 3 }, 'week'],
    [{}, 'qty'],
  ] as [Partial<Habit>, string][])('%j is %s', (h, kind) => {
    expect(habitLevelKind(h)).toBe(kind)
  })

  it('reads a count Minimo only through the kind that fits it, and in range', () => {
    expect([minimoTaps(water), minimoDays(water), minimoDays(climb)]).toEqual([1, null, 1])
    expect(minimoTaps({ ...water, perDay: 1 })).toBeNull()
    // perDay lowered below the stored Minimo: ignored until the form saves a fitting one.
    expect(minimoTaps({ ...water, perDay: 2, minimo: { value: 2, unit: 'tocchi', scope: 'taps' } })).toBeNull()
    expect(minimoDays({ ...climb, target: 7 })).toBeNull()
    // Multi-tap weekly: both Minimi; out of range or missing is ignored.
    expect([minimoTaps(gym), minimoDays(gym)]).toEqual([1, 2])
    expect(weekMinimoText(gym, 2)).toBe('≥2')
    expect(minimoDays({ ...gym, target: 2 })).toBeNull()
    expect(minimoDays({ ...gym, minimo: { value: 1, unit: 'tocchi', scope: 'taps' } })).toBeNull()
    // A days Minimo left from before perDay grew still reads as the week's; the taps one is then missing.
    const old = { ...gym, minimo: { value: 2, unit: 'giorni', scope: 'week' as const } }
    expect([minimoDays(old), minimoTaps(old)]).toEqual([2, null])
  })
})

describe('level text and options', () => {
  it('names the level with its value, then falls back to the words, then the bare label', () => {
    const h = levelled()
    expect(dayLevelLine(h, 'over', 45)).toBe('Corsa = Over (45 min)')
    expect(levelText(h, 'over')).toBe('Over (> 30 min)')
    expect(levelText(h, 'done')).toBe('Pieno (30 min)')
    expect(levelText(h, 'floor')).toBe('Minimo (10 min)')
    expect(levelText(h, 'over', 1.5)).toBe('Over (1.5 min)')
    expect(levelText(h, 'skip')).toBeNull()
    expect(dayLevelLine(h, 'fail')).toBeNull()
    expect(levelText(habit({ floor: 'scarpe ai piedi' }), 'floor')).toBe('Minimo (scarpe ai piedi)')
    expect([levelText(habit(), 'floor'), levelText(habit(), 'done'), levelText(habit(), 'over', 3)]).toEqual([
      'Minimo',
      'Pieno',
      'Over (3)',
    ])
    const avoid = habit({ direction: 'avoid', floor: 'un caffè', minimo: { value: 1, unit: 'caffè' } })
    expect([levelText(avoid, 'floor'), levelText(avoid, 'done')]).toEqual(['Nel limite (1 caffè)', 'Tenuto'])
  })

  it('groups a period by level', () => {
    expect(
      levelsBreakdown(levelled(), [
        { state: 'over', amount: 45 },
        { state: 'done' },
        { state: 'floor' },
        { state: 'done' },
        { state: 'skip' },
        { state: 'over', amount: 45 },
        { state: 'over' },
      ]),
    ).toBe('Minimo (10 min) x1, Pieno (30 min) x2, Over (45 min) x2, Over (> 30 min) x1')
    expect(levelsBreakdown(levelled(), [])).toBe('')
    expect(levelsBreakdown(climb, [{ state: 'done' }, { state: 'done' }])).toBe('Fatto x2')
  })

  it('levelOptions shows each level with its exact value, or asks for it', () => {
    const o = levelOptions(
      { minimo: { value: 10, unit: 'pagine' }, pieno: { value: 30, unit: 'pagine' }, floor: 'una pagina' },
      [],
    )
    expect(o.map((x) => x.icon)).toEqual(['🌱', '✅', '⚡'])
    expect(o[0]).toMatchObject({ label: 'Minimo', detail: '10 pagine', needsValue: false, error: null })
    expect(o[2]).toMatchObject({ detail: '> 30 pagine', error: null })
    const words = levelOptions({ floor: 'una pagina' }, [])
    expect(words[0]).toMatchObject({ detail: 'una pagina', needsValue: true })
    expect(words[1]).toMatchObject({ detail: '', needsValue: true })
  })

  it('refuses Over on a "don\'t" habit and before a multi-tap day is complete', () => {
    const avoid = levelOptions({ direction: 'avoid' }, [])
    expect([avoid[0]!.label, avoid[1]!.label]).toEqual(['Nel limite', 'Tenuto'])
    expect(avoid[2]!.error).toMatch(/don't/)
    expect(levelOptions({ perDay: 3 }, [{ count: 1 }])[2]!.error).toMatch(/3 taps/)
    expect(levelOptions({ perDay: 3 }, [{ count: 3 }])[2]!.error).toBeNull()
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
    expect([...d.states.values()]).toEqual(['over', 'floor', 'done', 'over'])
    // A bare Over is one press past Pieno (HB6): 2 x 30 min.
    expect([...d.amounts]).toEqual([
      ['2026-11-02', 45],
      ['2026-11-05', 60],
    ])
  })

  it('a multi-tap Over keeps its taps; a "don\'t" habit has no Over', () => {
    const d = habitDayStates(
      habit({ perDay: 3 }),
      [check('2026-11-02', { status: 'over', count: 5 }), check('2026-11-03', { status: 'over' })],
      new Set(),
      '2026-11-04',
    )
    expect(d.states.get('2026-11-02')).toBe('over')
    expect([d.counts.get('2026-11-02'), d.counts.get('2026-11-03')]).toEqual([5, 3])
    const avoid = habitDayStates(
      habit({ direction: 'avoid' }),
      [check('2026-11-02', { status: 'over', amount: 3 })],
      new Set(['2026-11-02']),
      '2026-11-02',
    )
    expect(avoid.states.get('2026-11-02')).toBe('done')
    expect(avoid.amounts.size).toBe(0)
  })

  it('Over counts as done in streaks and is a bonus in over30; it wins a box on the board', () => {
    const h = levelled()
    const checks = [
      check('2026-11-01'),
      check('2026-11-02', { status: 'over', amount: 50 }),
      check('2026-11-03', { status: 'floor' }),
      check('2026-11-04', { status: 'over' }),
    ]
    const s = habitStats(h, habitDayStates(h, checks, new Set(), '2026-11-04').states, '2026-11-04')
    expect([s.streak, s.done30, s.floor30, s.over30]).toEqual([4, 4, 1, 2])
    const data = deriveHabitDays([h], [check('2026-11-04', { status: 'over', amount: 45 })], '2026-11-04')
    expect(data.doneToday).toBe(1)
    expect(winsOn('over', undefined)).toBe(1)
    expect(buildLifeboard([h], data.boardData).boxes).toEqual([
      { day: '2026-11-04', habitId: 'h', n: 1, level: 'Over (45 min)' },
    ])
  })

  it('multi-tap: taps >= Minimo and < perDay = Minimo; = perDay = Pieno; > perDay = Over', () => {
    const day = (h: Habit, count: number) =>
      habitDayStates(h, [check('2026-11-24', { count })], new Set(), NOW).states.get('2026-11-24')
    expect([1, 2, 3, 4].map((n) => day(water, n))).toEqual(['floor', 'floor', 'done', 'over'])
    // Below the Minimo, or without one, the taps are only progress.
    const two = { ...water, minimo: { value: 2, unit: 'tocchi', scope: 'taps' as const } }
    const d = habitDayStates(two, [check('2026-11-24', { count: 1 })], new Set(), NOW)
    expect([d.states.has('2026-11-24'), d.counts.get('2026-11-24')]).toEqual([false, 1])
    expect(day({ ...water, minimo: undefined }, 2)).toBeUndefined()
    expect(levelText(water, 'over', 4)).toBe('Over (4 tocchi)')
    expect(overUnit(water)).toBe('tocchi')
    const o = levelOptions(water, [])
    expect(o.map((x) => x.detail)).toEqual(['1 tocco', '3 tocchi', '> 3 tocchi'])
    expect([o[0]!.needsValue, levelOptions({ ...water, minimo: undefined }, [])[0]!.needsValue]).toEqual([false, true])
  })
})

describe('weekly: the week judged on the Minimo in days', () => {
  it('weekStat: >= expected hit, >= Minimo held at the minimum, below missed', () => {
    const mon = '2026-11-23'
    const run = (days: string[], minimo?: number) => weekStat(mon, new Set(days), new Set(), 3, NOW, minimo)
    expect(run(['2026-11-23', '2026-11-25', '2026-11-27'], 1)).toMatchObject({ hit: true, atMinimo: false })
    expect(run(['2026-11-25'], 1)).toMatchObject({ done: 1, hit: true, atMinimo: true })
    expect(run([], 1)).toMatchObject({ hit: false, atMinimo: false })
    // Without a Minimo, one day of three is a miss.
    expect(run(['2026-11-25'])).toMatchObject({ hit: false })
  })

  it('habitStats keeps the weekly streak through a week held at the minimum', () => {
    const s = habitStats(
      climb,
      states({ '2026-11-04': 'done', '2026-11-05': 'done', '2026-11-06': 'done', '2026-11-11': 'done' }),
      '2026-11-17',
    )
    expect(s.lastWeeks.find((x) => x.start === '2026-11-09')).toMatchObject({ done: 1, atMinimo: true, hit: true })
    expect(s.bestStreak).toBe(2)
  })

  it('buildRecap: minimo, atMinimo and hit; no Minimo means a short week is a miss', () => {
    const r = recapOf(climb, states({ '2026-11-24': 'done', '2026-11-26': 'done' }))
    expect(r).toMatchObject({ done: 2, expected: 3, minimo: 1, atMinimo: true, hit: true })
    expect(recapOf(climb, states({}))).toMatchObject({ atMinimo: false, hit: false })
    const full = recapOf(climb, states({ '2026-11-24': 'done', '2026-11-25': 'done', '2026-11-26': 'done' }))
    expect(full).toMatchObject({ atMinimo: false, hit: true })
    const noMin = recapOf({ ...climb, minimo: undefined }, states({ '2026-11-24': 'done' }))
    expect(noMin.minimo).toBeUndefined()
    expect(noMin).toMatchObject({ atMinimo: false, hit: false })
  })

  it('a week held at the minimum: progress, calendar chip and exports', () => {
    expect(weekProgress(climb, 1)).toBe('Questa settimana 1/3 (minimo 1)')
    expect(weekProgress({ ...climb, minimo: undefined }, 2)).toBe('Questa settimana 2/3')
    const row = recapOf(climb, states({ '2026-11-24': 'done', '2026-11-26': 'done' }))
    const chip = plainWeekChip(climb, row, undefined, NOW)!
    expect(chip).toMatchObject({ kind: 'count', done: 2, of: 3, status: 'minimo', minimo: 1 })
    expect([chipText(chip), chipLabel(chip)]).toEqual(['2/3 🌱', 'Settimana tenuta al minimo: fatte 2 su 3 (minimo 1)'])
    const h = toLifeHabit(row)
    expect(weekHabitLine(h)).toContain('target 3/week, minimo 1 (3 expected): al minimo (≥1)')
    expect(weekHabitTotal(h, false)).toBe('🧗 Arrampicata 2/3 al minimo (≥1)')
    expect(monthHabitLine(h)).toContain('; al minimo (≥1)')
  })
})

describe('multi-tap weekly (HB1d): the day in taps, the week in days at least 🌱', () => {
  const taps = (counts: Record<string, number>, h = gym) =>
    habitDayStates(
      h,
      Object.entries(counts).map(([day, count]) => check(day, { count })),
      new Set(),
      NOW,
    ).states
  const recap = (counts: Record<string, number>, h = gym) => recapOf(h, taps(counts, h))

  it('the day: taps >= Minimo, = perDay, > perDay; the week: days at least 🌱 against the target', () => {
    expect(habitLevelKind(gym)).toBe('taps-week')
    const d = taps({ '2026-11-23': 1, '2026-11-24': 3, '2026-11-25': 4 })
    expect([...d.values()]).toEqual(['floor', 'done', 'over'])
    const full = recap({ '2026-11-23': 1, '2026-11-24': 3, '2026-11-25': 1, '2026-11-26': 4 })
    // UP1: a 🌱 day counts half in the week: 🌱 ✅ 🌱 ⚡ = 3 of 4, held at the Minimo (2).
    expect(full).toMatchObject({ done: 3, expected: 4, minimo: 2, atMinimo: true, hit: true })
    const all = recap({ '2026-11-23': 3, '2026-11-24': 3, '2026-11-25': 4, '2026-11-26': 3 })
    expect(all).toMatchObject({ done: 4, expected: 4, atMinimo: false, hit: true })
    const min = recap({ '2026-11-23': 1, '2026-11-25': 1 })
    expect(min).toMatchObject({ done: 1, minimo: 2, atMinimo: false, hit: false })
    // A day below the taps Minimo does not count.
    const two = habit({ ...gym, minimo: { value: 2, unit: 'tocchi', scope: 'taps', weekDays: 2 } })
    expect(recap({ '2026-11-23': 3, '2026-11-24': 1 }, two)).toMatchObject({ done: 1, atMinimo: false, hit: false })
    const s = habitStats(gym, taps({ '2026-11-23': 1, '2026-11-25': 3, '2026-11-26': 3 }), NOW)
    expect(s.lastWeeks.find((w) => w.start === '2026-11-23')).toMatchObject({ done: 2.5, atMinimo: true, hit: true })
  })
})

describe('weekly with a quantity a day (UP1): the day in quantities, a 🌱 day half in the week', () => {
  const walk = habit({
    name: 'Camminare',
    target: 3,
    pieno: { value: 10000, unit: 'passi' },
    minimo: { value: 5000, unit: 'passi', weekDays: 2 },
  })

  it('is its own kind only with a Pieno quantity; the Minimo keeps its days', () => {
    expect(habitLevelKind(walk)).toBe('qty-week')
    expect(habitLevelKind({ ...walk, pieno: undefined, minimo: { value: 2, unit: 'giorni', scope: 'week' } })).toBe(
      'week',
    )
    expect(minimoDays(walk)).toBe(2)
    expect(habitLevels(walk)).toEqual({
      minimo: { value: 5000, unit: 'passi' },
      pieno: { value: 10000, unit: 'passi' },
    })
    expect(overUnit(walk)).toBe('passi')
    expect(weekMinimoText(walk, 2)).toBe('≥2')
  })

  it('the day offers Minimo / Pieno / Over with the quantities; the exports print them', () => {
    expect(levelOptions(walk, []).map((o) => `${o.label} ${o.detail}`)).toEqual([
      'Minimo 5000 passi',
      'Pieno 10000 passi',
      'Over > 10000 passi',
    ])
    expect(levelText(walk, 'floor')).toBe('Minimo (5000 passi)')
    expect(levelText(walk, 'over', 14000)).toBe('Over (14000 passi)')
  })

  it('a 🌱 day weighs half in the week: 2 ✅ + 2 🌱 = 3 hits, 1 ✅ + 2 🌱 = 2 held at the Minimo', () => {
    expect([weekDayWeight('floor'), weekDayWeight('done'), weekDayWeight('over'), weekDayWeight('skip')]).toEqual([
      0.5, 1, 1, 0,
    ])
    const hit = states({ '2026-11-23': 'done', '2026-11-24': 'floor', '2026-11-25': 'done', '2026-11-26': 'floor' })
    expect(recapOf(walk, hit)).toMatchObject({ done: 3, expected: 3, atMinimo: false, hit: true })
    const held = states({ '2026-11-23': 'done', '2026-11-24': 'floor', '2026-11-26': 'floor' })
    expect(recapOf(walk, held)).toMatchObject({ done: 2, atMinimo: true, hit: true })
    const short = states({ '2026-11-23': 'done', '2026-11-24': 'floor' })
    expect(recapOf(walk, short)).toMatchObject({ done: 1.5, atMinimo: false, hit: false })
    const s = habitStats(walk, hit, NOW)
    expect(s.lastWeeks.find((w) => w.start === '2026-11-23')).toMatchObject({ done: 3, hit: true, atMinimo: false })
    expect(weekProgress(walk, 2.5)).toBe('Questa settimana 2,5/3 (minimo 2)')
    expect(daysCountText(3)).toBe('3')
  })

  it('a daily habit still judges the day: a 🌱 day holds it whole', () => {
    const daily = habit({ pieno: { value: 30, unit: 'min' }, minimo: { value: 10, unit: 'min' } })
    const s = habitStats(daily, states({ '2026-11-23': 'floor', '2026-11-24': 'floor' }), NOW)
    expect(s.lastWeeks.find((w) => w.start === '2026-11-23')?.done).toBe(2)
  })

  it('the form: an optional Pieno quantity turns a weekly habit into this kind and round-trips', () => {
    const f = { ...newForm(NOW, 'forever'), name: 'Camminare', target: 3, minimoDays: 2 }
    expect(levelsProblem(f)).toBeNull()
    const typed = { ...f, pienoValue: '10000', pienoUnit: 'passi' }
    expect(levelsProblem(typed)).toMatch(/Minimo/)
    const ok = { ...typed, minimoValue: '5000', minimoUnit: 'passi' }
    expect(levelsProblem(ok)).toBeNull()
    expect(levelsProblem({ ...ok, minimoDays: 0 })).toMatch(/giorni a settimana/)
    const saved = withLevels(ok)
    expect([saved.minimo, saved.pieno]).toEqual([
      { value: 5000, unit: 'passi', weekDays: 2 },
      { value: 10000, unit: 'passi' },
    ])
    const back = toForm({ ...walk, minimo: saved.minimo, pieno: saved.pieno })
    expect(back).toMatchObject({ minimoValue: '5000', pienoValue: '10000', minimoDays: 2 })
    expect(levelsProblem(back)).toBeNull()
  })
})

describe('"don\'t" habits: clean ✅, within the limit 🌱, past it ❌', () => {
  const kept = (fails: string[]) => {
    const m = new Map<string, HabitDayState>()
    for (let i = 0; i < 7; i++) m.set(`2026-11-${23 + i}`, 'done')
    for (const d of fails) m.set(d, 'fail')
    return m
  }

  it('slips a day: the day is judged on the taps (0 kept, <= limit 🌱, more ❌)', () => {
    const phone = habit({ direction: 'avoid', graceScope: 'day', grace: 2 })
    expect(habitLevelKind(phone)).toBe('slips-day')
    const d = habitDayStates(
      phone,
      [check('2026-11-24', { status: 'fail', count: 2 }), check('2026-11-25', { status: 'fail', count: 3 })],
      new Set(['2026-11-23', '2026-11-24', '2026-11-25']),
      '2026-11-25',
    )
    expect(['23', '24', '25'].map((n) => d.states.get(`2026-11-${n}`))).toEqual(['done', 'floor', 'fail'])
    expect(levelText(phone, 'floor')).toBe('Nel limite (2 scivoloni al giorno)')
  })

  it('slips a week: the week is judged (0 ✅, <= grace 🌱 al minimo, more ❌)', () => {
    const snack = habit({ name: 'Snack', emoji: '🍫', direction: 'avoid', grace: 1 })
    expect(recapOf(snack, kept([]))).toMatchObject({ hit: true, atMinimo: false })
    const one = recapOf(snack, kept(['2026-11-25']))
    expect(one).toMatchObject({ hit: true, atMinimo: true, graceUsed: 1 })
    expect(recapOf(snack, kept(['2026-11-25', '2026-11-26']))).toMatchObject({ hit: false, atMinimo: false })
    const life = toLifeHabit(one)
    expect(life.minimoText).toBe('≤1')
    expect(weekHabitLine(life)).toContain(': al minimo (≤1)')
    expect(weekHabitTotal(life, false)).toBe('🍫 Snack 1 slip/limit 1 al minimo (≤1)')
    const s = habitStats(snack, kept(['2026-11-25']), NOW)
    expect(s.lastWeeks.find((w) => w.start === '2026-11-23')).toMatchObject({ hit: true, atMinimo: true })
  })
})

describe('measured habits: levels from the data', () => {
  it('app limits: 0 proven ✅, up to the grace 🌱, more ❌', () => {
    const yt = habit({
      name: 'YouTube',
      emoji: '📺',
      direction: 'avoid',
      measure: 'app-limits',
      measureLimits: [{ app: 'YouTube', minutes: 30 }],
      grace: 2,
    })
    const run = (minutes: number) =>
      buildRecap(
        [yt],
        new Map([['h', kept7()]]),
        new Map(),
        week,
        NOW,
        undefined,
        undefined,
        new Map([['2026-11-23', [{ app: 'YouTube', minutes }]]]),
      )[0]!
    const kept7 = () =>
      new Map<string, HabitDayState>(Array.from({ length: 7 }, (_, i) => [`2026-11-${23 + i}`, 'done']))
    expect(run(210)).toMatchObject({ hit: true, atMinimo: false })
    const one = run(225) // 1 extension
    expect(one).toMatchObject({ hit: true, atMinimo: true })
    expect(one.measured!.weeks[0]).toMatchObject({ atMinimo: true, slips: 1 })
    expect(run(300)).toMatchObject({ hit: false, atMinimo: false })
    const line = weekHabitLine(toLifeHabit(one))
    expect(line).toContain('verified at least 1 extensions')
    expect(line).toContain('al minimo (≤2)')
    expect(levelOptions(yt, [])).toEqual([])
  })

  it('money: within the share ✅, within +X% 🌱, more ❌', () => {
    expect([overPctOf({ over: 0, allowed: 1000 }), overPctOf({ over: 60, allowed: 1000 })]).toEqual([0, 6])
    const ev = (overPct: number) => ({
      kind: 'money' as const,
      month: '2026-11',
      asOf: '2026-11-29',
      day: 29,
      days: 30,
      verified: overPct ? 1 : 0,
      cats: [],
      missing: [],
      overPct,
    })
    expect(measuredHit(true, 0, ev(6), 0, 10)).toBe(true)
    expect(measuredAtMinimo(true, 1, ev(6))).toBe(true)
    expect(measuredHit(true, 0, ev(12), 0, 10)).toBe(false)
    expect(measuredAtMinimo(true, 0, ev(0))).toBe(false)
    const soldi = habit({ direction: 'avoid', measure: 'money', minimo: { value: 10, unit: '%', scope: 'pct' } })
    expect([minimoPct(soldi), weekMinimoText(soldi)]).toEqual([10, '≤10%'])
    expect(levelDetail(habitLevels(soldi).minimo)).toBe('10% sul budget')
  })
})

describe('recaps and the Life exports carry level + value', () => {
  it('counts Over as done, apart as a bonus; the week and month lines and the json carry the levels', () => {
    const h = levelled()
    const maps = habitDaysMaps(
      [h],
      [
        check('2026-11-02', { status: 'floor' }),
        check('2026-11-03'),
        check('2026-11-04', { status: 'over', amount: 45 }),
        check('2026-11-05', { status: 'skip' }),
      ],
      '2026-11-08',
    )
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
    expect(row).toMatchObject({ done: 3, floor: 1, over: 1, skip: 1 })
    const lh = toLifeHabit(row!)
    const levels = 'Minimo (10 min) x1, Pieno (30 min) x1, Over (45 min) x1'
    expect(lh.levelsText).toBe(levels)
    expect(weekHabitLine(lh)).toContain(`: 3 done (${levels}), 1 rest`)
    expect(monthHabitLine(lh)).toContain(`: 3 done (${levels}) of `)
    expect(habitsForJson([lh])[0]).toMatchObject({
      done: 3,
      over: 1,
      minimo: { value: 10, unit: 'min' },
      pieno: { value: 30, unit: 'min' },
      levels,
    })
  })
})

describe('validation caps and storage', () => {
  it('a level value is > 0, rounded to 2 decimals, capped; a level is { value, unit }, unit trimmed and clipped', () => {
    expect(cleanLevelValue(10.006)).toBe(10.01)
    expect([0, -3, 0.001, Number.NaN, '10'].map(cleanLevelValue)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ])
    expect(cleanLevelValue(MAX_LEVEL_VALUE * 2)).toBe(MAX_LEVEL_VALUE)
    expect(cleanLevelTarget({ value: 3, unit: ' km ' })).toEqual({ value: 3, unit: 'km' })
    expect(cleanLevelTarget({ value: 3 })).toEqual({ value: 3, unit: '' })
    expect(cleanLevelTarget({ value: 3, unit: 'x'.repeat(40) })?.unit).toHaveLength(MAX_LEVEL_UNIT_LENGTH)
    expect([{ value: 0, unit: 'km' }, null, [3, 'km']].map(cleanLevelTarget)).toEqual([undefined, undefined, undefined])
  })

  it.each([
    [
      { value: 2, unit: 'tocchi', scope: 'taps' },
      { value: 2, unit: 'tocchi', scope: 'taps' },
    ],
    [
      { value: 1.4, unit: 'giorni', scope: 'week' },
      { value: 1, unit: 'giorni', scope: 'week' },
    ],
    [
      { value: 10, unit: 'min', scope: 'nope' },
      { value: 10, unit: 'min' },
    ],
    [
      { value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 },
      { value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 },
    ],
    [
      { value: 1, unit: 'tocchi', scope: 'taps', weekDays: 9 },
      { value: 1, unit: 'tocchi', scope: 'taps' },
    ],
    // weekDays goes with scope taps or a quantity (UP1, 'qty-week'), never with scope week.
    [
      { value: 2, unit: 'giorni', scope: 'week', weekDays: 2 },
      { value: 2, unit: 'giorni', scope: 'week' },
    ],
    [
      { value: 10, unit: 'min', weekDays: 2 },
      { value: 10, unit: 'min', weekDays: 2 },
    ],
    [
      { value: 10, unit: 'min', weekDays: 0 },
      { value: 10, unit: 'min' },
    ],
  ])('cleanLevelTarget %j', (input, out) => {
    expect(cleanLevelTarget(input)).toEqual(out)
  })

  it('the habits import takes a scoped Minimo (weekDays with scope taps only) and shows it', () => {
    const plan = (minimo: unknown, key = 'minimo') =>
      parseHabitsPlanJson(JSON.stringify({ habits: [{ name: 'Palestra', perDay: 3, target: 4, [key]: minimo }] }))
    const ok = plan({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })
    expect(ok.ok && ok.plan.habits[0]!.minimo).toEqual({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })
    expect(plan({ value: 1.5, unit: 'x', scope: 'week' }).ok).toBe(false)
    expect(plan({ value: 3, unit: 'x', scope: 'taps' }, 'pieno').ok).toBe(false)
    expect(plan({ value: 2, unit: 'giorni', scope: 'week', weekDays: 2 }).ok).toBe(false)
    // UP1: a quantity Minimo of a weekly habit carries its days Minimo.
    const qty = plan({ value: 5000, unit: 'passi', weekDays: 2 })
    expect(qty.ok && qty.plan.habits[0]!.minimo).toEqual({ value: 5000, unit: 'passi', weekDays: 2 })
    expect(showValue('minimo', { value: 5000, unit: 'passi', weekDays: 2 })).toBe('5000 passi, 2 giorni a settimana')
    expect(plan({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 1.5 }).ok).toBe(false)
    expect(plan({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 7 }).ok).toBe(false)
    expect(showValue('minimo', { value: 1, unit: 'tocchi', scope: 'taps' })).toBe('1 tocco al giorno')
    expect(showValue('minimo', { value: 2, unit: 'giorni', scope: 'week' })).toBe('2 giorni a settimana')
    expect(showValue('minimo', { value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })).toBe(
      '1 tocco al giorno, 2 giorni a settimana',
    )
  })

  it('the form reads a typed level (comma decimals too) and round-trips a stored one', () => {
    expect(parseLevelInput('1,5', 'km')).toEqual({ value: 1.5, unit: 'km' })
    expect([parseLevelInput(' ', 'km'), parseLevelInput('abc', 'km')]).toEqual([undefined, undefined])
    const v = withLevels({ ...newForm('2026-11-01', 'forever'), minimoValue: '10', minimoUnit: 'pagine' })
    expect(v.minimo).toEqual({ value: 10, unit: 'pagine' })
    expect(v.pieno).toBeUndefined()
    const f = toForm(levelled())
    expect([f.minimoValue, f.minimoUnit, f.pienoValue, f.pienoUnit]).toEqual(['10', 'min', '30', 'min'])
  })
})

describe('levelsProblem (precise levels are required)', () => {
  const base = {
    direction: 'do' as const,
    measure: undefined,
    perDay: 1,
    target: 7,
    minimoTaps: 0,
    minimoDays: 0,
    avoidLimit: 'week' as const,
    minimoMeal: 0,
    minimoPct: 0,
    grace: 0,
    measureMealMin: 1,
    minimoValue: '10',
    minimoUnit: 'min',
    pienoValue: '30',
    pienoUnit: 'min',
  }
  const blank = { ...base, minimoValue: '', minimoUnit: '', pienoValue: '', pienoUnit: '' }

  it('multi-tap and weekly habits need their Minimo in taps / days, below perDay / target; none with target 1', () => {
    const w = { ...blank, perDay: 3 }
    expect(levelsProblem(w)).toMatch(/tocchi al giorno.*da 1 a 2/)
    expect(levelsProblem({ ...w, minimoTaps: 2 })).toBeNull()
    expect(levelsProblem({ ...w, minimoTaps: 3 })).toMatch(/sotto i 3 tocchi/)
    const c = { ...blank, target: 3 }
    expect(levelsProblem(c)).toMatch(/giorni a settimana.*da 1 a 2/)
    expect(levelsProblem({ ...c, minimoDays: 1 })).toBeNull()
    expect(levelsProblem({ ...c, minimoDays: 3 })).toMatch(/sotto i 3 giorni/)
    expect(levelsProblem({ ...blank, target: 1 })).toBeNull()
  })

  it('a daily quantity habit: Minimo below Pieno, both with value and unit', () => {
    expect(levelsProblem(base)).toBeNull()
    expect(levelsProblem({ ...base, minimoValue: '1,5' })).toBeNull()
    // Different units are not compared.
    expect(levelsProblem({ ...base, minimoValue: '50', minimoUnit: 'pagine' })).toBeNull()
    expect(levelsProblem({ ...base, pienoValue: '' })).toMatch(/Pieno/)
    expect(levelsProblem({ ...base, pienoUnit: ' ' })).toMatch(/unità del Pieno/)
    expect(levelsProblem({ ...base, minimoValue: 'abc' })).toMatch(/Minimo/)
    expect(levelsProblem({ ...base, minimoUnit: '' })).toMatch(/unità del Minimo/)
    expect(levelsProblem({ ...base, minimoValue: '30' })).toMatch(/più piccolo/)
    expect(levelsProblem({ ...base, minimoUnit: 'MIN', minimoValue: '40' })).toMatch(/più piccolo/)
  })

  it('a "don\'t" habit: an amount limit needs its limit, slips need only the grace chips', () => {
    const avoid = { ...base, direction: 'avoid' as const, avoidLimit: 'amount' as const, pienoValue: '', pienoUnit: '' }
    expect(levelsProblem(avoid)).toBeNull()
    expect(levelsProblem({ ...avoid, minimoValue: '' })).toMatch(/limite/)
    const slips = { ...blank, direction: 'avoid' as const }
    expect(levelsProblem({ ...slips, avoidLimit: 'day', grace: 0 })).toBeNull()
    expect(levelsProblem({ ...slips, avoidLimit: 'week', grace: 2 })).toBeNull()
  })

  it('a multi-tap weekly habit needs both Minimi and re-checks when perDay or target change', () => {
    const g = { ...blank, perDay: 3, target: 4 }
    expect(levelsProblem(g)).toMatch(/tocchi al giorno.*da 1 a 2/)
    expect(levelsProblem({ ...g, minimoDays: 2 })).toMatch(/tocchi/)
    expect(levelsProblem({ ...g, minimoTaps: 1 })).toMatch(/giorni a settimana.*da 1 a 3/)
    expect(levelsProblem({ ...g, minimoTaps: 1, minimoDays: 2 })).toBeNull()
    // Target 1: no days Minimo below it, the taps one is enough.
    expect(levelsProblem({ ...g, target: 1, minimoTaps: 1 })).toBeNull()
    const set = { ...g, minimoTaps: 2, minimoDays: 3 }
    expect(levelsProblem(set)).toBeNull()
    expect(levelsProblem({ ...set, perDay: 2 })).toMatch(/sotto i 2 tocchi/)
    expect(levelsProblem({ ...set, target: 3 })).toMatch(/sotto i 3 giorni/)
    // Every day now: the week is not judged. One tap a day: the days Minimo alone.
    expect(levelsProblem({ ...set, target: 7 })).toBeNull()
    expect(levelsProblem({ ...set, perDay: 1 })).toBeNull()
  })

  it('withLevels stores only the Minimo that fits, Pieno implicit; toForm reads it back', () => {
    const f = { ...newForm(NOW, 'forever'), name: 'Acqua', perDay: 3, minimoTaps: 1, pienoValue: '30' }
    const saved = withLevels(f)
    expect(saved.minimo).toEqual({ value: 1, unit: 'tocchi', scope: 'taps' })
    expect(saved.pieno).toBeUndefined()
    const weekly = withLevels({ ...f, perDay: 1, target: 3, minimoDays: 2, pienoValue: '' })
    expect(weekly.minimo).toEqual({ value: 2, unit: 'giorni', scope: 'week' })
    expect(weekly.pieno).toBeUndefined()
    const daily = withLevels({ ...f, perDay: 1, minimoValue: '10', minimoUnit: 'min', pienoUnit: 'min' })
    expect([daily.minimo, daily.pieno]).toEqual([
      { value: 10, unit: 'min' },
      { value: 30, unit: 'min' },
    ])
    const stored: Habit = { id: 'h', name: 'Acqua', emoji: '💧', createdAt: 0, perDay: 3, minimo: saved.minimo }
    const back = toForm(stored)
    expect(back).toMatchObject({ minimoTaps: 1, minimoDays: 0, minimoValue: '', minimoUnit: '' })
    expect(levelsProblem(back)).toBeNull()
    // An old multi-tap habit with a quantity Minimo is listed as missing its levels.
    expect(levelsProblem(toForm({ ...stored, minimo: { value: 10, unit: 'min' } }))).toMatch(/tocchi/)
  })

  it('withLevels keeps one source per kind and toForm reads it back', () => {
    const f = { ...newForm(NOW, 'forever'), name: 'X', direction: 'avoid' as const, grace: 2 }
    const day = withLevels({ ...f, avoidLimit: 'day', minimoValue: '1', minimoUnit: 'caffè' })
    expect(day).toMatchObject({ graceScope: 'day', grace: 2, minimo: undefined, pieno: undefined })
    const amount = withLevels({ ...f, avoidLimit: 'amount', minimoValue: '1', minimoUnit: 'caffè' })
    expect(amount).toMatchObject({ graceScope: 'week', grace: 0, minimo: { value: 1, unit: 'caffè' } })
    const back = (v: typeof amount) => toForm({ ...v, id: 'h', createdAt: 0 } as unknown as Habit).avoidLimit
    expect([back(day), back(amount)]).toEqual(['day', 'amount'])
    expect(withLevels({ ...f, measure: 'money', minimoPct: 10 }).minimo).toEqual({ value: 10, unit: '%', scope: 'pct' })
    const meal = withLevels({ ...f, direction: 'do', measure: 'meal-diary', measureMealMin: 3, minimoMeal: 2 })
    expect(meal.minimo).toEqual({ value: 2, unit: 'voci', scope: 'taps' })
  })

  it('"don\'t" and measured habits: app limits, money and meal diary each need their own Minimo', () => {
    const apps = { ...blank, direction: 'avoid' as const, measure: 'app-limits' as const }
    expect(levelsProblem(apps)).toMatch(/estensioni/)
    expect(levelsProblem({ ...apps, grace: 2 })).toBeNull()
    const money = { ...blank, direction: 'avoid' as const, measure: 'money' as const }
    expect(levelsProblem(money)).toMatch(/budget/)
    expect(levelsProblem({ ...money, minimoPct: 10 })).toBeNull()
    const meal = { ...blank, measure: 'meal-diary' as const, measureMealMin: 3 }
    expect(levelsProblem(meal)).toMatch(/voci al giorno.*da 1 a 2/)
    expect(levelsProblem({ ...meal, minimoMeal: 2 })).toBeNull()
    expect(levelsProblem({ ...meal, minimoMeal: 2, measureMealMin: 2 })).toMatch(/sotto le 2 voci/)
    // Pieno 1 entry has no Minimo to set.
    expect(levelsProblem({ ...blank, measure: 'meal-diary' })).toBeNull()
  })
})
