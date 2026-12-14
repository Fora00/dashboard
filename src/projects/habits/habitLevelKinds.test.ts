// HB1c (owner 2026-12-02): what the Minimo counts depends on the kind of habit.
// Multi-tap: taps a day (a day reaching them is Minimo by itself); weekly
// (target < 7): days a week (the week is judged, a day is just "Fatto");
// daily single: a quantity, as in HB1.
import { describe, expect, it } from 'vitest'
import '../../test/fakeDb'
import type { Habit, HabitCheck, HabitDayState } from '../../lib/db'
import { cleanLevelTarget } from '../../lib/habitCaps'
import { toLifeHabit, weekHabitLine, weekHabitTotal, monthHabitLine, habitsForJson } from '../life/model/habits'
import { habitDayStates } from './habitDayStates'
import { chipLabel, chipText, plainWeekChip } from './habitCalendarData'
import { levelOptions, weekProgress } from './habitLevelOptions'
import {
  habitLevelKind,
  habitLevels,
  levelDetail,
  minimoMeal,
  minimoPct,
  weekMinimoText,
  levelText,
  levelsBreakdown,
  minimoDays,
  minimoTaps,
  overUnit,
} from './habitLevels'
import { buildRecap, recapPeriod } from './habitRecapData'
import { habitStats, weekStat } from './habitStats'
import { measuredAtMinimo, measuredHit } from './habitMeasure'
import { overPctOf } from './habitMoney'
import { withMealDiaryChecks } from './habitMealDiary'
import { parseHabitsPlanJson, showValue } from './habitsPlan'

const habit = (extra: Partial<Habit> = {}): Habit => ({
  id: 'h',
  name: 'Arrampicata',
  emoji: '🧗',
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
const states = (o: Record<string, HabitDayState>) => new Map(Object.entries(o))

const water = habit({ name: 'Acqua', perDay: 3, minimo: { value: 1, unit: 'tocchi', scope: 'taps' } })
const climb = habit({ target: 3, minimo: { value: 1, unit: 'giorni', scope: 'week' } })

describe('habitLevelKind', () => {
  it('picks the kind: measured, avoid, taps, week, quantity', () => {
    expect(habitLevelKind({ measure: 'meal-diary', target: 3 })).toBe('count')
    expect(habitLevelKind({ measure: 'app-limits', direction: 'avoid' })).toBe('apps')
    expect(habitLevelKind({ measure: 'money', direction: 'avoid' })).toBe('money')
    expect(habitLevelKind({ direction: 'avoid' })).toBe('slips-week')
    expect(habitLevelKind({ direction: 'avoid', graceScope: 'day', grace: 0 })).toBe('slips-day')
    expect(habitLevelKind({ direction: 'avoid', grace: 2 })).toBe('slips-week')
    // A quantity limit with no slips grace: an amount limit ("1 caffè").
    expect(habitLevelKind({ direction: 'avoid', minimo: { value: 1, unit: 'caffè' } })).toBe('amount')
    // Old rows: a weekly grace wins over a quantity limit typed in HB1.
    expect(habitLevelKind({ direction: 'avoid', grace: 1, minimo: { value: 1, unit: 'caffè' } })).toBe('slips-week')
    expect(habitLevelKind({ perDay: 3 })).toBe('taps')
    expect(habitLevelKind({ perDay: 2, target: 3 })).toBe('taps-week')
    expect(habitLevelKind({ target: 3 })).toBe('week')
    expect(habitLevelKind({})).toBe('qty')
  })

  it('reads a count Minimo only through the kind that fits it, and in range', () => {
    expect(minimoTaps(water)).toBe(1)
    expect(minimoDays(water)).toBeNull()
    expect(minimoDays(climb)).toBe(1)
    expect(minimoTaps({ ...water, perDay: 1 })).toBeNull()
    // perDay lowered by the import below the stored Minimo: ignored until the form saves a fitting one.
    expect(minimoTaps({ ...water, perDay: 2, minimo: { value: 2, unit: 'tocchi', scope: 'taps' } })).toBeNull()
    expect(minimoDays({ ...climb, target: 7 })).toBeNull()
  })
})

describe('multi-tap: the day from its taps', () => {
  const day = (count: number) =>
    habitDayStates(water, [check('2026-11-24', { count })], new Set(), '2026-12-02').states.get('2026-11-24')

  it('taps >= Minimo and < perDay = Minimo; = perDay = Pieno; > perDay = Over', () => {
    expect(day(1)).toBe('floor')
    expect(day(2)).toBe('floor')
    expect(day(3)).toBe('done')
    expect(day(4)).toBe('over')
  })

  it('below the Minimo, or without one, the taps are only progress', () => {
    const two = { ...water, minimo: { value: 2, unit: 'tocchi', scope: 'taps' as const } }
    const d = habitDayStates(two, [check('2026-11-24', { count: 1 })], new Set(), '2026-12-02')
    expect(d.states.has('2026-11-24')).toBe(false)
    expect(d.counts.get('2026-11-24')).toBe(1)
    const none = habitDayStates(
      { ...water, minimo: undefined },
      [check('2026-11-24', { count: 2 })],
      new Set(),
      '2026-12-02',
    )
    expect(none.states.has('2026-11-24')).toBe(false)
  })

  it('levels read in taps', () => {
    const { minimo, pieno } = habitLevels(water)
    expect(minimo).toEqual({ value: 1, unit: 'tocco' })
    expect(pieno).toEqual({ value: 3, unit: 'tocchi' })
    expect(levelText(water, 'floor')).toBe('Minimo (1 tocco)')
    expect(levelText(water, 'done')).toBe('Pieno (3 tocchi)')
    expect(levelText(water, 'over', 4)).toBe('Over (4 tocchi)')
    expect(overUnit(water)).toBe('tocchi')
    const o = levelOptions(water, [])
    expect(o.map((x) => x.detail)).toEqual(['1 tocco', '3 tocchi', '> 3 tocchi'])
    expect(o[0]!.needsValue).toBe(false)
    expect(levelOptions({ ...water, minimo: undefined }, [])[0]!.needsValue).toBe(true)
  })
})

describe('weekly: the week judged on the Minimo in days', () => {
  it('weekStat: >= expected hit, >= Minimo held at the minimum, below missed', () => {
    const done = (days: string[]) => new Set(days)
    const mon = '2026-11-23'
    const full = weekStat(mon, done(['2026-11-23', '2026-11-25', '2026-11-27']), new Set(), 3, '2026-12-02', 1)
    expect(full).toMatchObject({ hit: true, atMinimo: false })
    const min = weekStat(mon, done(['2026-11-25']), new Set(), 3, '2026-12-02', 1)
    expect(min).toMatchObject({ done: 1, hit: true, atMinimo: true })
    const miss = weekStat(mon, done([]), new Set(), 3, '2026-12-02', 1)
    expect(miss).toMatchObject({ hit: false, atMinimo: false })
    // Without a Minimo, one day of three is a miss as before.
    expect(weekStat(mon, done(['2026-11-25']), new Set(), 3, '2026-12-02')).toMatchObject({ hit: false })
  })

  it('habitStats keeps the weekly streak through a week held at the minimum', () => {
    const s = habitStats(
      climb,
      states({ '2026-11-04': 'done', '2026-11-05': 'done', '2026-11-06': 'done', '2026-11-11': 'done' }),
      '2026-11-17',
    )
    const w = s.lastWeeks.find((x) => x.start === '2026-11-09')!
    expect(w).toMatchObject({ done: 1, atMinimo: true, hit: true })
    expect(s.bestStreak).toBe(2)
  })

  const recap = (st: Record<string, HabitDayState>, h: Habit = climb) =>
    buildRecap([h], new Map([['h', states(st)]]), new Map(), recapPeriod('week', '2026-11-23'), '2026-12-02')[0]!

  it('buildRecap: minimo, atMinimo and hit', () => {
    const r = recap({ '2026-11-24': 'done', '2026-11-26': 'done' })
    expect(r).toMatchObject({ done: 2, expected: 3, minimo: 1, atMinimo: true, hit: true })
    expect(recap({})).toMatchObject({ atMinimo: false, hit: false })
    const full = recap({ '2026-11-24': 'done', '2026-11-25': 'done', '2026-11-26': 'done' })
    expect(full).toMatchObject({ atMinimo: false, hit: true })
    const noMin = recap({ '2026-11-24': 'done' }, { ...climb, minimo: undefined })
    expect(noMin.minimo).toBeUndefined()
    expect(noMin).toMatchObject({ atMinimo: false, hit: false })
  })

  it('the calendar chip of a finished week held at the minimum', () => {
    const row = recap({ '2026-11-24': 'done' })
    const chip = plainWeekChip(climb, row, undefined, '2026-12-02')!
    expect(chip).toMatchObject({ kind: 'count', done: 1, of: 3, status: 'minimo', minimo: 1 })
    expect(chipText(chip)).toBe('1/3 🌱')
    expect(chipLabel(chip)).toBe('Settimana tenuta al minimo: fatte 1 su 3 (minimo 1)')
  })

  it('a day is just "Fatto"; the levels are days a week', () => {
    expect(levelText(climb, 'done')).toBe('Fatto')
    expect(levelText(climb, 'over', 2)).toBe('Over (2)')
    expect(overUnit(climb)).toBeUndefined()
    expect(levelsBreakdown(climb, [{ state: 'done' }, { state: 'done' }])).toBe('Fatto x2')
    expect(habitLevels(climb).minimo).toEqual({ value: 1, unit: 'giorno a settimana' })
    expect(habitLevels(climb).pieno).toEqual({ value: 3, unit: 'giorni a settimana' })
    const o = levelOptions(climb, [])
    expect(o.map((x) => x.label)).toEqual(['Fatto', 'Over'])
    expect(weekProgress(climb, 1)).toBe('Questa settimana 1/3 (minimo 1)')
    expect(weekProgress({ ...climb, minimo: undefined }, 2)).toBe('Questa settimana 2/3')
    expect(weekProgress(water, 1)).toBeNull()
  })

  it('the export says "al minimo (≥1)"', () => {
    const h = toLifeHabit(recap({ '2026-11-24': 'done', '2026-11-26': 'done' }))
    expect(h).toMatchObject({ weekMinimo: 1, atMinimo: true, hit: true })
    const line = weekHabitLine(h)
    expect(line).toContain('2 done, 0 rest')
    expect(line).toContain('target 3/week, minimo 1 (3 expected): al minimo (≥1)')
    expect(weekHabitTotal(h, false)).toBe('🧗 Arrampicata 2/3 al minimo (≥1)')
    expect(monthHabitLine(h)).toContain('; al minimo (≥1)')
    expect(habitsForJson([h])[0]).toMatchObject({ weekMinimo: 1, atMinimo: true, hit: true })
    const full = toLifeHabit(recap({ '2026-11-24': 'done', '2026-11-25': 'done', '2026-11-26': 'done' }))
    expect(weekHabitLine(full)).toContain('(3 expected): hit')
  })
})

describe('storage', () => {
  it('cleanLevelTarget keeps a count scope (whole number) and drops an unknown one', () => {
    expect(cleanLevelTarget({ value: 2, unit: 'tocchi', scope: 'taps' })).toEqual({
      value: 2,
      unit: 'tocchi',
      scope: 'taps',
    })
    expect(cleanLevelTarget({ value: 1.4, unit: 'giorni', scope: 'week' })).toEqual({
      value: 1,
      unit: 'giorni',
      scope: 'week',
    })
    expect(cleanLevelTarget({ value: 10, unit: 'min', scope: 'nope' })).toEqual({ value: 10, unit: 'min' })
    // Old rows (no scope) are unchanged.
    expect(cleanLevelTarget({ value: 10, unit: 'min' })).toEqual({ value: 10, unit: 'min' })
  })

  it('the habits import takes a scoped Minimo and shows it', () => {
    const ok = parseHabitsPlanJson(
      JSON.stringify({ habits: [{ name: 'Acqua', perDay: 3, minimo: { value: 1, unit: 'tocchi', scope: 'taps' } }] }),
    )
    expect(ok.ok && ok.plan.habits[0]!.minimo).toEqual({ value: 1, unit: 'tocchi', scope: 'taps' })
    const bad = parseHabitsPlanJson(
      JSON.stringify({ habits: [{ name: 'Acqua', minimo: { value: 1.5, unit: 'x', scope: 'week' } }] }),
    )
    expect(bad.ok).toBe(false)
    const pienoScope = parseHabitsPlanJson(
      JSON.stringify({ habits: [{ name: 'Acqua', pieno: { value: 3, unit: 'x', scope: 'taps' } }] }),
    )
    expect(pienoScope.ok).toBe(false)
    expect(showValue('minimo', { value: 1, unit: 'tocchi', scope: 'taps' })).toBe('1 tocco al giorno')
    expect(showValue('minimo', { value: 2, unit: 'giorni', scope: 'week' })).toBe('2 giorni a settimana')
  })
})

// HB1d (owner 2026-12-02): a multi-tap habit with a weekly target has both Minimi: the day in taps, the week
// in days that reached at least 🌱.
describe('multi-tap weekly: the day in taps, the week in days', () => {
  const gym = habit({
    name: 'Palestra',
    perDay: 3,
    target: 4,
    minimo: { value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 },
  })
  const taps = (counts: Record<string, number>) =>
    habitDayStates(
      gym,
      Object.entries(counts).map(([day, count]) => check(day, { count })),
      new Set(),
      '2026-12-02',
    )

  it('reads both Minimi', () => {
    expect(habitLevelKind(gym)).toBe('taps-week')
    expect(minimoTaps(gym)).toBe(1)
    expect(minimoDays(gym)).toBe(2)
    expect(weekMinimoText(gym, 2)).toBe('≥2')
    // Out of range or missing: ignored (the Habits page asks for it).
    expect(minimoDays({ ...gym, target: 2 })).toBeNull()
    expect(minimoDays({ ...gym, minimo: { value: 1, unit: 'tocchi', scope: 'taps' } })).toBeNull()
    // A days Minimo left from before perDay grew still reads as the week's; the taps one is then missing.
    const old = { ...gym, minimo: { value: 2, unit: 'giorni', scope: 'week' as const } }
    expect(minimoDays(old)).toBe(2)
    expect(minimoTaps(old)).toBeNull()
  })

  it('the day: taps >= Minimo 🌱, = perDay ✅, > perDay ⚡', () => {
    const d = taps({ '2026-11-23': 1, '2026-11-24': 3, '2026-11-25': 4 }).states
    expect(d.get('2026-11-23')).toBe('floor')
    expect(d.get('2026-11-24')).toBe('done')
    expect(d.get('2026-11-25')).toBe('over')
    expect(levelText(gym, 'floor')).toBe('Minimo (1 tocco)')
    expect(levelOptions(gym, []).map((x) => x.detail)).toEqual(['1 tocco', '3 tocchi', '> 3 tocchi'])
  })

  const recap = (counts: Record<string, number>) =>
    buildRecap(
      [gym],
      new Map([['h', taps(counts).states]]),
      new Map(),
      recapPeriod('week', '2026-11-23'),
      '2026-12-02',
    )[0]!

  it('the week: days at least 🌱 >= target ✅, >= days Minimo 🌱, fewer missed', () => {
    const full = recap({ '2026-11-23': 1, '2026-11-24': 3, '2026-11-25': 1, '2026-11-26': 4 })
    expect(full).toMatchObject({ done: 4, expected: 4, minimo: 2, atMinimo: false, hit: true })
    // Two Minimo days: the week is held at its minimum.
    const min = recap({ '2026-11-23': 1, '2026-11-25': 1 })
    expect(min).toMatchObject({ done: 2, minimo: 2, atMinimo: true, hit: true })
    // One day, and a day below the taps Minimo does not count.
    const two = habit({ ...gym, minimo: { value: 2, unit: 'tocchi', scope: 'taps', weekDays: 2 } })
    const short = buildRecap(
      [two],
      new Map([
        [
          'h',
          habitDayStates(
            two,
            [check('2026-11-23', { count: 3 }), check('2026-11-24', { count: 1 })],
            new Set(),
            '2026-12-02',
          ).states,
        ],
      ]),
      new Map(),
      recapPeriod('week', '2026-11-23'),
      '2026-12-02',
    )[0]!
    expect(short).toMatchObject({ done: 1, atMinimo: false, hit: false })
    const stat = weekStat(
      '2026-11-23',
      new Set(['2026-11-23', '2026-11-25']),
      new Set(),
      4,
      '2026-12-02',
      minimoDays(gym),
    )
    expect(stat).toMatchObject({ hit: true, atMinimo: true })
    const s = habitStats(gym, taps({ '2026-11-23': 1, '2026-11-25': 2 }).states, '2026-12-02')
    expect(s.lastWeeks.find((w) => w.start === '2026-11-23')).toMatchObject({ done: 2, atMinimo: true, hit: true })
  })

  it('chip, hold sheet and exports show the days Minimo', () => {
    const row = recap({ '2026-11-23': 1, '2026-11-25': 1 })
    const chip = plainWeekChip(gym, row, undefined, '2026-12-02')!
    expect(chip).toMatchObject({ kind: 'count', done: 2, of: 4, status: 'minimo', minimo: 2 })
    expect(chipText(chip)).toBe('2/4 🌱')
    expect(weekProgress(gym, 1)).toBe('Questa settimana 1/4 (minimo 2)')
    const h = toLifeHabit(row)
    expect(h).toMatchObject({ weekMinimo: 2, atMinimo: true, hit: true })
    expect(weekHabitTotal(h, false)).toBe('🧗 Palestra 2/4 al minimo (≥2)')
    expect(weekHabitLine(h)).toContain('Minimo (1 tocco) x2')
  })

  it('storage: weekDays survives the round trip, old rows unchanged', () => {
    expect(cleanLevelTarget({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })).toEqual({
      value: 1,
      unit: 'tocchi',
      scope: 'taps',
      weekDays: 2,
    })
    expect(cleanLevelTarget({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 9 })).toEqual({
      value: 1,
      unit: 'tocchi',
      scope: 'taps',
    })
    // Only with scope taps.
    expect(cleanLevelTarget({ value: 2, unit: 'giorni', scope: 'week', weekDays: 2 })).toEqual({
      value: 2,
      unit: 'giorni',
      scope: 'week',
    })
    expect(cleanLevelTarget({ value: 10, unit: 'min', weekDays: 2 })).toEqual({ value: 10, unit: 'min' })
  })

  it('the habits import takes weekDays with scope taps only, and shows both', () => {
    const plan = (minimo: unknown) =>
      parseHabitsPlanJson(JSON.stringify({ habits: [{ name: 'Palestra', perDay: 3, target: 4, minimo }] }))
    const ok = plan({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })
    expect(ok.ok && ok.plan.habits[0]!.minimo).toEqual({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })
    expect(plan({ value: 2, unit: 'giorni', scope: 'week', weekDays: 2 }).ok).toBe(false)
    expect(plan({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 1.5 }).ok).toBe(false)
    expect(plan({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 7 }).ok).toBe(false)
    expect(showValue('minimo', { value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })).toBe(
      '1 tocco al giorno, 2 giorni a settimana',
    )
  })
})

// Extension (owner 2026-12-02): "don't" and measured habits get levels too.
describe('"don\'t" habits: clean ✅, within the limit 🌱, past it ❌', () => {
  const week = recapPeriod('week', '2026-11-23')
  const kept = (fails: string[]) => {
    const m = new Map<string, HabitDayState>()
    for (let i = 0; i < 7; i++) m.set(`2026-11-${23 + i}`, 'done')
    for (const d of fails) m.set(d, 'fail')
    return m
  }
  const recapOf = (h: Habit, fails: string[]) =>
    buildRecap([h], new Map([['h', kept(fails)]]), new Map(), week, '2026-12-02')[0]!

  it('slips a day: the day is judged on the taps (0 kept, <= limit 🌱, more ❌)', () => {
    const phone = habit({ direction: 'avoid', graceScope: 'day', grace: 2 })
    expect(habitLevelKind(phone)).toBe('slips-day')
    const d = habitDayStates(
      phone,
      [check('2026-11-24', { status: 'fail', count: 2 }), check('2026-11-25', { status: 'fail', count: 3 })],
      new Set(['2026-11-23', '2026-11-24', '2026-11-25']),
      '2026-11-25',
    )
    expect(d.states.get('2026-11-23')).toBe('done')
    expect(d.states.get('2026-11-24')).toBe('floor')
    expect(d.states.get('2026-11-25')).toBe('fail')
    expect(habitLevels(phone).minimo).toEqual({ value: 2, unit: 'scivoloni al giorno' })
    expect(levelText(phone, 'floor')).toBe('Nel limite (2 scivoloni al giorno)')
  })

  it('slips a week: the week is judged (0 ✅, <= grace 🌱 al minimo, more ❌)', () => {
    const snack = habit({ name: 'Snack', emoji: '🍫', direction: 'avoid', grace: 1 })
    expect(recapOf(snack, [])).toMatchObject({ hit: true, atMinimo: false })
    const one = recapOf(snack, ['2026-11-25'])
    expect(one).toMatchObject({ hit: true, atMinimo: true, graceUsed: 1 })
    expect(recapOf(snack, ['2026-11-25', '2026-11-26'])).toMatchObject({ hit: false, atMinimo: false })
    const life = toLifeHabit(one)
    expect(life.minimoText).toBe('≤1')
    expect(weekHabitLine(life)).toContain(': al minimo (≤1)')
    expect(weekHabitTotal(life, false)).toBe('🍫 Snack 1 slip/limit 1 al minimo (≤1)')
    // The stats mark the same week, for the tile ring and the overview bars.
    const s = habitStats(snack, kept(['2026-11-25']), '2026-12-02')
    expect(s.lastWeeks.find((w) => w.start === '2026-11-23')).toMatchObject({ hit: true, atMinimo: true })
  })

  it('an amount limit: a quantity, the day marked by hand', () => {
    const coffee = habit({ direction: 'avoid', minimo: { value: 1, unit: 'caffè' }, floor: 'prima di mezzogiorno' })
    expect(habitLevelKind(coffee)).toBe('amount')
    expect(levelText(coffee, 'floor')).toBe('Nel limite (1 caffè)')
    expect(levelOptions(coffee, []).map((o) => o.label)).toEqual(['Nel limite', 'Tenuto', 'Over'])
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
    const week = recapPeriod('week', '2026-11-23')
    const kept = new Map<string, HabitDayState>()
    for (let i = 0; i < 7; i++) kept.set(`2026-11-${23 + i}`, 'done')
    const run = (minutes: number) =>
      buildRecap(
        [yt],
        new Map([['h', kept]]),
        new Map(),
        week,
        '2026-12-02',
        undefined,
        undefined,
        new Map([['2026-11-23', [{ app: 'YouTube', minutes }]]]),
      )[0]!
    expect(run(210)).toMatchObject({ hit: true, atMinimo: false })
    const one = run(225) // 1 extension
    expect(one).toMatchObject({ hit: true, atMinimo: true })
    expect(one.measured!.weeks[0]).toMatchObject({ atMinimo: true, slips: 1 })
    expect(run(300)).toMatchObject({ hit: false, atMinimo: false })
    const life = toLifeHabit(one)
    expect(weekHabitLine(life)).toContain('verified at least 1 extensions')
    expect(weekHabitLine(life)).toContain('al minimo (≤2)')
    expect(levelOptions(yt, [])).toEqual([])
  })

  it('money: within the share ✅, within +X% 🌱, more ❌', () => {
    expect(overPctOf({ over: 0, allowed: 1000 })).toBe(0)
    expect(overPctOf({ over: 60, allowed: 1000 })).toBe(6)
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
    expect(minimoPct(soldi)).toBe(10)
    expect(weekMinimoText(soldi)).toBe('≤10%')
    expect(levelDetail(habitLevels(soldi).minimo)).toBe('10% sul budget')
  })

  it('meal diary: Minimo entries 🌱, Pieno ✅, more than Pieno ⚡', () => {
    const diary = habit({
      id: 'm',
      measure: 'meal-diary',
      measureMealMin: 3,
      minimo: { value: 2, unit: 'voci', scope: 'taps' },
    })
    expect(minimoMeal(diary)).toBe(2)
    const counts = new Map([
      ['2026-11-23', 1],
      ['2026-11-24', 2],
      ['2026-11-25', 3],
      ['2026-11-26', 4],
    ])
    const checks = withMealDiaryChecks([diary], [], counts, '2026-12-02')
    const d = habitDayStates(diary, checks, new Set(), '2026-12-02')
    expect(d.states.has('2026-11-23')).toBe(false)
    expect(d.states.get('2026-11-24')).toBe('floor')
    expect(d.states.get('2026-11-25')).toBe('done')
    expect(d.states.get('2026-11-26')).toBe('over')
    expect(d.amounts.get('2026-11-26')).toBe(4)
    expect(levelText(diary, 'over', 4)).toBe('Over (4 voci)')
    expect(levelText(diary, 'floor')).toBe('Minimo (2 voci)')
    // A stored check still wins.
    const manual = withMealDiaryChecks(
      [diary],
      [{ ...check('2026-11-26'), habitId: 'm', status: 'skip' }],
      counts,
      '2026-12-02',
    )
    expect(habitDayStates(diary, manual, new Set(), '2026-12-02').states.get('2026-11-26')).toBe('skip')
  })
})
