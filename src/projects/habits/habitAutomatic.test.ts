import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, LifeScreenDayData } from '../../lib/db'
import { automaticFrom, isAutomatic, isAutomaticOn } from './habitAutomatic'

const AUTOMATIC_FROM = automaticFrom('app-limits')!
import { appLimitsDayChecks, withAutomaticChecks } from './habitAppLimitsDays'
import { habitDaysMaps } from './habitDayStates'
import { measuredWeekEvidence, partialDayExtensions, withMoney } from './habitMeasure'
import { buildRecap, recapPeriod } from './habitRecapData'

// Invented fixtures: apps "App A" (limit 30) and "App B" (limit 10).
const MON = '2026-12-14'
const TODAY = '2026-12-17' // Thursday, still partial
const created = new Date('2026-11-02T12:00').getTime()

const phone = (extra: Partial<Habit> = {}): Habit => ({
  id: 'p',
  name: 'Habit P',
  emoji: '•',
  createdAt: created,
  direction: 'avoid',
  grace: 4,
  measure: 'app-limits',
  measureLimits: [
    { app: 'App A', minutes: 30 },
    { app: 'App B', minutes: 10 },
  ],
  ...extra,
})
const meals = (extra: Partial<Habit> = {}): Habit => ({
  id: 'm',
  name: 'Habit M',
  emoji: '•',
  createdAt: created,
  direction: 'do',
  target: 7,
  measure: 'meal-diary',
  ...extra,
})
const check = (habitId: string, day: string, extra: Partial<HabitCheck> = {}): HabitCheck => ({
  id: `c-${habitId}-${day}`,
  habitId,
  day,
  createdAt: 1,
  ...extra,
})
/** A measured day: minutes per app (iPhone). */
const day = (a: number, b: number, partial = false): LifeScreenDayData => ({
  partial,
  mac: 0,
  iphone: (a + b) * 60,
  ipad: 0,
  night: 0,
  claude: { sessions: 0, seconds: 0, messages: 0, nightMessages: 0, projects: {} } as never,
  categories: {},
  apps: { iphone: { 'App A': a * 60, 'App B': b * 60 }, ipad: {}, mac: {}, web: {} },
})

const screen = new Map<string, LifeScreenDayData>([
  ['2026-12-13', day(90, 10)], // before the switch: no mark
  ['2026-12-14', day(30, 10)], // 0 extensions
  ['2026-12-15', day(60, 10)], // App A +30 -> 2
  ['2026-12-16', day(31, 11)], // +1 and +1 -> 2 (ceil)
  ['2026-12-17', day(120, 0, true)], // today, partial: no mark
])

describe('which habits are automatic', () => {
  it('is a property of the measure, from AUTOMATIC_FROM on', () => {
    expect(isAutomatic(phone())).toBe(true)
    expect(isAutomatic(meals())).toBe(true)
    expect(isAutomatic({ measure: 'money' })).toBe(false)
    expect(isAutomatic({ measure: undefined })).toBe(false)
    expect(isAutomaticOn(phone(), AUTOMATIC_FROM)).toBe(true)
    expect(isAutomaticOn(phone(), '2026-12-13')).toBe(false)
  })
})

describe('app-limits day marks', () => {
  it('kept at 0, slipped with the count, nothing on a partial or unmeasured day or before the switch', () => {
    const out = appLimitsDayChecks([phone()], screen, TODAY)
    expect(out.map((c) => [c.day, c.status ?? 'done', c.count ?? 0])).toEqual([
      ['2026-12-14', 'done', 0],
      ['2026-12-15', 'fail', 2],
      ['2026-12-16', 'fail', 2],
    ])
    expect(out.every((c) => c.auto === 'app-limits')).toBe(true)
  })

  it('3 extensions in a day = a slip of 3', () => {
    const out = appLimitsDayChecks([phone()], new Map([['2026-12-14', day(30, 40)]]), TODAY)
    expect(out[0]).toMatchObject({ status: 'fail', count: 2 })
    const three = appLimitsDayChecks([phone()], new Map([['2026-12-14', day(75, 10)]]), TODAY)
    expect(three[0]).toMatchObject({ status: 'fail', count: 3 })
  })

  it('the week sum of the marks is the week verified (partial day left out, shown as "so far")', () => {
    const out = appLimitsDayChecks([phone()], screen, TODAY)
    const ev = measuredWeekEvidence(phone().measureLimits!, screen, MON)!
    expect(out.reduce((n, c) => n + (c.count ?? 0), 0)).toBe(ev.verified)
    expect(ev.verified).toBe(4)
    expect(Object.keys(ev.days!)).not.toContain(TODAY)
    expect(partialDayExtensions(phone().measureLimits!, screen, TODAY)).toBe(6)
    expect(partialDayExtensions(phone().measureLimits!, screen, '2026-12-16')).toBeNull()
  })
})

describe('withAutomaticChecks: data only from the switch, the past as recorded', () => {
  it('ignores a hand "done" from the switch, keeps one before it', () => {
    const stored = [check('p', '2026-12-13'), check('p', '2026-12-15'), check('p', '2026-12-18')]
    const out = withAutomaticChecks([phone()], stored, { screen }, TODAY)
    expect(out.filter((c) => !c.auto).map((c) => c.day)).toEqual(['2026-12-13'])
    const states = habitDaysMaps([phone()], out, TODAY).states.get('p')!
    expect(states.get('2026-12-13')).toBe('done')
    expect(states.get('2026-12-14')).toBe('done')
    expect(states.get('2026-12-15')).toBe('fail') // weekly grace: each slipped day is a slip
  })

  it('a phone day without measured data, and today, stay unmarked (no kept fill-in)', () => {
    const out = withAutomaticChecks([phone()], [check('x', '2026-12-18')], { screen: new Map() }, '2026-12-18')
    const states = habitDaysMaps([phone()], out, '2026-12-18').states.get('p')!
    expect(states.get('2026-12-18')).toBeUndefined()
    expect(states.get('2026-12-14')).toBeUndefined()
    // Before the switch, the old rule still fills kept days in.
    expect(states.get('2026-12-12')).toBeUndefined() // no activity that day
  })

  it('meal diary: a hand "done" from the switch with no entries does not count; on 13/12 it does', () => {
    const stored = [check('m', '2026-12-13'), check('m', '2026-12-14'), check('m', '2026-12-15', { status: 'skip' })]
    const out = withAutomaticChecks([meals()], stored, { mealCounts: new Map([['2026-12-16', 2]]) }, TODAY)
    const states = habitDaysMaps([meals()], out, TODAY).states.get('m')!
    expect(states.get('2026-12-13')).toBe('done')
    expect(states.get('2026-12-14')).toBeUndefined()
    expect(states.get('2026-12-15')).toBeUndefined() // no rest days by hand
    expect(states.get('2026-12-16')).toBe('over')
  })

  it('before the switch a hand mark still wins over the diary', () => {
    const stored = [check('m', '2026-12-12', { status: 'fail' })]
    const out = withAutomaticChecks([meals()], stored, { mealCounts: new Map([['2026-12-12', 1]]) }, TODAY)
    expect(habitDaysMaps([meals()], out, TODAY).states.get('m')!.get('2026-12-12')).toBe('fail')
  })

  it('other habits are untouched', () => {
    const other: Habit = { ...meals(), id: 'o', measure: undefined }
    const stored = [check('o', '2026-12-15')]
    expect(withAutomaticChecks([other], stored, {}, TODAY)).toBe(stored)
  })
})

describe('the phone week verdict reads the marks', () => {
  it('manual slips = verified; within the weekly grace of 4 the week holds at Minimo', () => {
    const h = phone()
    const out = withAutomaticChecks([h], [], { screen }, TODAY)
    const m = habitDaysMaps([h], out, TODAY)
    const row = buildRecap(
      [h],
      m.states,
      m.notes,
      recapPeriod('week', MON),
      TODAY,
      m.counts,
      m.slips,
      withMoney(new Map(), undefined, screen),
    )[0]!
    const w = row.measured!.weeks[0]!
    expect(w.manual).toBe(4)
    expect(w.evidence!.verified).toBe(4)
    expect(row.hit).toBe(true)
    expect(row.atMinimo).toBe(true)
  })
})

describe('the week export of automatic habits', () => {
  it('phone: measured days, kept / over, extensions; meal: automatic (diary)', async () => {
    const { deriveHabitDays } = await import('./habitDaysData')
    const { lifeHabitsFor } = await import('../life/week/lifeHabits')
    const { weekHabitLine } = await import('../life/model/habits')
    const habits = [phone(), meals()]
    const checks = withAutomaticChecks(
      habits,
      [check('m', '2026-12-14')],
      { screen, mealCounts: new Map([['2026-12-15', 1]]) },
      TODAY,
    )
    const data = deriveHabitDays(habits, checks, TODAY, withMoney(new Map(), undefined, screen))
    const lines = lifeHabitsFor(data, recapPeriod('week', MON), TODAY).map(weekHabitLine)
    const p = lines.find((l) => l.includes('Habit P'))!
    expect(p).toContain('automatic, measured 3/7 days: 1 kept, 2 over (4 extensions)')
    expect(p).toContain('App A 121m vs 90m allowed (3 x 30m): +3')
    const m = lines.find((l) => l.includes('Habit M'))!
    expect(m).toContain('1 done')
    expect(m).toContain('automatic (diary)')
  })
})
