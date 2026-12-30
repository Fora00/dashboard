import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, HabitVersion, LifeAutoDayData, LifeScreenDayData } from '../../lib/db'
import { addDays } from '../../lib/dates'
import { deriveHabitDays } from './habitDaysData'
import { displayCell, habitBounds } from './habitDayStates'
import { withAutomaticChecks } from './habitAppLimitsDays'
import { dataUntilText } from './habitAutomaticLines'
import { toForm, withLevels } from './habitFormDefaults'
import { judgeWeek } from './habitJudge'
import { withScreen } from './habitMeasure'
import { buildRecap, recapPeriod } from './habitRecapData'
import { habitStats } from './habitStats'
import { attachHistory, rulesOf } from './habitVersions'

// RV8: the rules of the weeks from Monday 4/1/2027. Made-up habits only.

const A = '2027-01-04'
const B = '2027-01-11'
const C = '2027-01-18'
const at = (day: string) => new Date(`${day}T12:00:00`).getTime()
const habit = (extra: Partial<Habit> = {}): Habit =>
  ({ id: 'h', name: 'Prova', emoji: '🧪', createdAt: at('2027-01-04'), ...extra }) as Habit
const marks = (monday: string, offsets: number[], extra: Partial<HabitCheck> = {}, habitId = 'h'): HabitCheck[] =>
  offsets.map((i) => ({ id: `${habitId}${monday}${i}`, habitId, day: addDays(monday, i), createdAt: 0, ...extra }))
const ALL = [0, 1, 2, 3, 4, 5, 6]

interface Data {
  screen?: ReadonlyMap<string, LifeScreenDayData>
  autoDays?: ReadonlyMap<string, LifeAutoDayData>
}
function setup(habits: Habit[], stored: HabitCheck[], today: string, data: Data = {}) {
  const apps = withScreen(new Map(), data.screen)
  const d = deriveHabitDays(habits, withAutomaticChecks(habits, stored, data, today), today, apps, data.autoDays)
  const h = habits[0]!
  const states = d.states.get(h.id)!
  const slips = d.slips.get(h.id)
  return {
    d,
    states,
    week: (monday: string) => judgeWeek({ habit: h, states, slips, apps, today }, monday),
    stats: habitStats(h, states, today, { slips, apps }),
    recap: (kind: 'week' | 'month', anchor: string) =>
      buildRecap([h], d.states, d.notes, recapPeriod(kind, anchor), today, d.counts, d.slips, apps, d.amounts)[0]!,
  }
}
const phone = (m: number): LifeScreenDayData => ({ partial: false, apps: { iphone: { 'App A': m * 60 } } }) as never
/** Minutes per day from a Monday; null = not measured. */
const measured = (monday: string, minutes: (number | null)[]) =>
  minutes.flatMap((m, i) => (m === null ? [] : [[addDays(monday, i), phone(m)] as const]))
const apps = (grace: number, graceScope: 'day' | 'week') =>
  habit({
    direction: 'avoid',
    measure: 'app-limits',
    measureLimits: [{ app: 'App A', minutes: 30 }],
    grace,
    graceScope,
  })

describe('judgeWeek, a habit to do', () => {
  it('a running week is in progress against its whole target, never missed', () => {
    const s = setup([habit()], marks(A, [0]), '2027-01-07')
    expect(s.week(A)).toMatchObject({ status: 'progress', hit: null, expected: 7, due: 4 })
    expect(setup([habit()], marks(A, [0]), B).week(A).status).toBe('miss')
  })
  it('the first week asks for its share of the target', () => {
    const h = habit({ target: 5, createdAt: at('2027-01-07') })
    const s = setup([h], marks(A, [3, 4]), B)
    expect(s.week(A)).toMatchObject({ status: 'miss', expected: 3 })
    expect(setup([h], marks(A, [3, 4, 5]), B).week(A).status).toBe('hit')
    // The habit page and the recap say the same.
    expect(s.stats.lastWeeks.at(-1)).toMatchObject({ status: 'miss', expected: 3 })
    expect(s.recap('week', A)).toMatchObject({ status: 'miss', expected: 3 })
  })
  it('a week of only rest has no verdict and leaves the streak as it was', () => {
    const h = habit({ target: 3 })
    const s = setup([h], [...marks(A, [0, 1, 2]), ...marks(B, ALL, { status: 'skip' })], C)
    expect(s.week(B)).toMatchObject({ status: 'none', hit: null })
    expect(s.stats.streak).toBe(1)
  })
  it('an experiment planned ahead starts at its cycle', () => {
    const h = habit({ kind: 'experiment', cycleStart: B, createdAt: at('2027-01-04') })
    const s = setup([h], marks(B, [0]), addDays(B, 1))
    expect(s.week(A).status).toBe('none')
    expect(s.stats.gap).toBe(0)
  })
})

describe('missing data is never a miss', () => {
  const climb = habit({ target: 2, measure: 'sessions', measureSport: 'climb' })
  const chats = habit({ measure: 'chat-reach', measureMealMin: 1 })
  // Exported on Wednesday 6/1, never again: Wednesday was still growing.
  const autoDays = new Map<string, LifeAutoDayData>([
    [A, { climb: 1, run: 0, reach: 2 }],
    [addDays(A, 1), { climb: 0, run: 0, reach: 3 }],
    [addDays(A, 2), { climb: 0, run: 0, reach: 0 }],
  ])
  it('sessions: the days after the last export are to verify, the ones before are real zeros', () => {
    const s = setup([climb], [], B, { autoDays })
    expect(ALL.map((i) => s.states.get(addDays(A, i)))).toEqual([
      'done',
      undefined,
      ...Array<string>(5).fill('unverified'),
    ])
    expect(s.week(A)).toMatchObject({ status: 'unverified', hit: null })
    expect(s.recap('week', A).status).toBe('unverified')
    expect(dataUntilText(s.states, B)).toBe('dati fino al 5 gen')
  })
  it('sessions: once the data is there, a week below the target is missed', () => {
    const s = setup([climb], [], B, { autoDays: new Map([...autoDays, [B, { climb: 0, run: 0 }]]) })
    expect(s.week(A).status).toBe('miss')
  })
  it('chats: the streak survives the days not arrived', () => {
    const s = setup([chats], [], B, { autoDays })
    expect(s.stats.streak).toBe(2)
    expect(s.stats.gap).toBe(0)
    expect(displayCell(chats, addDays(A, 4), s.states.get(addDays(A, 4)), B, habitBounds(chats, s.states))).toBe(
      'unverified',
    )
  })
  it('a "don\'t" habit by hand: a week nobody logged has no verdict', () => {
    const h = habit({ direction: 'avoid', createdAt: at('2027-01-01') })
    expect(setup([h], [], C).week(A)).toMatchObject({ status: 'unverified', hit: null })
  })
})

describe('app limits', () => {
  const run = (h: Habit, minutes: (number | null)[], stored: HabitCheck[] = [], today = B) =>
    setup([h], stored, today, { screen: new Map(measured(A, minutes)) })
  it('a weekly tolerance counts extensions, not days', () => {
    // One day with 5 extensions (105 min over 30), tolerance 4.
    expect(run(apps(4, 'week'), [105, 0, 0, 0, 0, 0, 0]).week(A).status).toBe('miss')
    expect(run(apps(4, 'week'), [45, 45, 45, 45, 0, 0, 0]).week(A).status).toBe('minimo')
  })
  it('a daily tolerance is missed by one day past it', () => {
    expect(run(apps(4, 'day'), [90, 90, 90, 90, 90, 90, 90]).week(A).status).toBe('minimo')
    expect(run(apps(4, 'day'), [105, 0, 0, 0, 0, 0, 0]).week(A).status).toBe('miss')
    expect(run(apps(4, 'day'), [0, 0, 0, 0, 0, 0, 0]).week(A).status).toBe('hit')
  })
  it('a paused day leaves the evidence', () => {
    const s = run(apps(4, 'day'), [150, 0, 0, 0, 0, 0, 0], marks(A, [0], { status: 'skip' }))
    expect(s.week(A)).toMatchObject({ status: 'hit', expected: 6, measured: { manual: 0, slips: 0 } })
    expect(s.week(A).measured!.evidence!.verified).toBe(0)
  })
  it('a day missing in the middle drops out; the last days missing keep the week to verify', () => {
    expect(run(apps(4, 'day'), [0, null, 0, 0, 0, 0, 0]).week(A).status).toBe('hit')
    expect(run(apps(4, 'day'), [0, 0, 0, 0, 0, null, null]).week(A).status).toBe('unverified')
    expect(
      run(
        apps(4, 'day'),
        ALL.map(() => null),
      ).week(A).status,
    ).toBe('unverified')
  })
  it('saving the form keeps a daily tolerance daily', () => {
    expect(withLevels(toForm(apps(4, 'day'))).graceScope).toBe('day')
    expect(withLevels(toForm(apps(4, 'week'))).graceScope).toBe('week')
  })
})

describe('month, archive, rest of others', () => {
  it('the month is the sum of the weeks whose Monday falls in it', () => {
    expect(recapPeriod('month', '2027-03-10')).toMatchObject({ from: '2027-03-01', to: '2027-04-04' })
    expect(recapPeriod('month', '2027-01-01')).toMatchObject({ from: A, to: '2027-01-31' })
    expect(recapPeriod('month', '2026-12-01')).toMatchObject({ from: '2026-12-01', to: '2026-12-31' })
    const h = habit({ target: 3 })
    // Hit, all rest, missed: 1 week of 2, and the rest week asks nothing.
    const s = setup([h], [...marks(A, [4, 5, 6]), ...marks(B, ALL, { status: 'skip' }), ...marks(C, [0])], '2027-01-25')
    const m = s.recap('month', '2027-01-01')
    expect(m.weeks).toEqual({ hit: 1, judged: 2, unverified: 0 })
    const weeks = [A, B, C, '2027-01-25'].map((w) => s.recap('week', w))
    expect(m.done).toBe(weeks.reduce((n, w) => n + w.done, 0))
    expect(m.expected).toBe(weeks.reduce((n, w) => n + w.expected, 0))
  })
  it('halfway through, the month asks only for the weeks begun', () => {
    const s = setup([habit({ target: 3 })], marks(A, [0, 1, 2]), addDays(B, 2))
    expect(s.recap('month', '2027-01-01')).toMatchObject({ done: 3, expected: 6, hit: true })
  })
  it('the days in the archive are not judged and the streak starts again from the restore', () => {
    const h = habit()
    const version = (kind: 'archive' | 'unarchive', day: string): HabitVersion => ({
      id: kind,
      habitId: 'h',
      validFrom: day,
      kind,
      rules: rulesOf(h),
      before: rulesOf(h),
      changes: [],
      source: 'form',
      createdAt: at(day),
      updatedAt: at(day),
    })
    const [back] = attachHistory([h], [version('archive', addDays(A, 6)), version('unarchive', C)])
    const s = setup([back!], [...marks(A, ALL), ...marks(C, [0, 1])], addDays(C, 1))
    expect(s.week(B).status).toBe('none')
    expect(s.stats).toMatchObject({ streak: 2, bestStreak: 7, gap: 0 })
  })
  it('one habit on holiday does not prove another was kept (S1-6)', () => {
    const avoid = habit({ direction: 'avoid' })
    const other = habit({ id: 'o', name: 'Altra' })
    const s = setup([avoid, other], marks(A, ALL, { status: 'skip' }, 'o'), B)
    expect(s.states.get(A)).toBeUndefined()
    expect(s.week(A).status).toBe('unverified')
    const used = setup([avoid, other], marks(A, ALL, {}, 'o'), B)
    expect(used.week(A).status).toBe('hit')
  })
})
