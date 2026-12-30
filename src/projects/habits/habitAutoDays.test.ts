// HB-AUTO2: habits marked by the per-day counts of life_auto_days (Notion sessions, chats reached).
// Invented fixtures only ("Habit A", "Habit B", invented counts).
import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, HabitRules, HabitVersion, LifeAutoDayData } from '../../lib/db'
import { autoDayCount, autoDaysChecks, autoDaysLine, isProvisionalDay, reachTotal } from './habitAutoDays'
import { withAutomaticChecks } from './habitAppLimitsDays'
import { automaticSince, isAutomaticOn } from './habitAutomatic'
import { automaticTodayLine } from './habitAutomaticLines'
import { countDayCheck } from './habitCountDays'
import { activeDaysOf, habitDayStates } from './habitDayStates'
import { habitLevels, mealPieno, minimoMeal } from './habitLevels'
import { habitChangeLines, withHistory } from './habitVersions'
import { levelsProblem, newForm, toForm, withLevels } from './habitFormDefaults'

const created = (day: string) => new Date(`${day}T12:00:00`).getTime()
const TODAY = '2026-12-17'

const climb = (extra: Partial<Habit> = {}): Habit => ({
  id: 'a',
  name: 'Habit A',
  emoji: '•',
  createdAt: created('2026-12-15'),
  direction: 'do',
  target: 3,
  measure: 'sessions',
  measureSport: 'climb',
  ...extra,
})
const chats = (extra: Partial<Habit> = {}): Habit => ({
  id: 'b',
  name: 'Habit B',
  emoji: '•',
  createdAt: created('2026-12-15'),
  direction: 'do',
  target: 7,
  measure: 'chat-reach',
  measureMealMin: 4,
  minimo: { value: 2, unit: 'persone', scope: 'taps' },
  ...extra,
})
const check = (habitId: string, day: string, extra: Partial<HabitCheck> = {}): HabitCheck => ({
  id: `c-${habitId}-${day}`,
  habitId,
  day,
  createdAt: 1,
  ...extra,
})
const version = (habitId: string, validFrom: string, rules: HabitRules, before?: HabitRules): HabitVersion => ({
  id: `v-${habitId}-${validFrom}`,
  habitId,
  validFrom,
  kind: 'edit',
  rules,
  ...(before ? { before } : {}),
  changes: habitChangeLines(before, rules),
  source: 'form',
  createdAt: 1,
  updatedAt: 1,
})

const days = new Map<string, LifeAutoDayData>([
  ['2026-12-10', { climb: 1, reach: 5 }], // before the habits exist
  ['2026-12-15', { climb: 1, run: 1, reach: 1 }],
  ['2026-12-16', { climb: 2, run: 0, reach: 2 }],
  ['2026-12-17', { run: 1, reach: 6 }], // today
])

describe('the two measures are automatic', () => {
  it('reads the right count for each rule', () => {
    expect(autoDayCount(climb(), { climb: 2, run: 1 })).toBe(2)
    expect(autoDayCount(climb({ measureSport: 'run' }), { climb: 2, run: 1 })).toBe(1)
    expect(autoDayCount(chats(), { climb: 2, reach: 3 })).toBe(3)
    expect(autoDayCount(chats(), undefined)).toBe(0)
  })

  it('levels: sessions Pieno 1 without a Minimo; chats Minimo 2, Pieno 4 (4 when unset)', () => {
    expect(mealPieno(climb())).toBe(1)
    expect(minimoMeal(climb())).toBeNull()
    expect(mealPieno(chats())).toBe(4)
    expect(mealPieno(chats({ measureMealMin: undefined }))).toBe(4)
    expect(minimoMeal(chats())).toBe(2)
    expect(habitLevels(chats())).toMatchObject({
      minimo: { value: 2, unit: 'persone' },
      pieno: { value: 4, unit: 'persone' },
    })
    expect(habitLevels(climb()).pieno).toMatchObject({ value: 1, unit: 'sessione' })
  })
})

describe('countDayCheck (the shared count rule)', () => {
  it('maps a count to nothing, Minimo, Pieno or Over', () => {
    expect(countDayCheck('chat-reach', 'b', TODAY, 1, 4, 2)).toBeNull()
    expect(countDayCheck('chat-reach', 'b', TODAY, 2, 4, 2)).toMatchObject({ status: 'floor', auto: 'chat-reach' })
    expect(countDayCheck('chat-reach', 'b', TODAY, 4, 4, 2)?.status).toBeUndefined()
    expect(countDayCheck('chat-reach', 'b', TODAY, 6, 4, 2)).toMatchObject({ status: 'over', amount: 6 })
    expect(countDayCheck('sessions', 'a', TODAY, 0, 1, null)).toBeNull()
  })
})

describe('day marks', () => {
  it('sessions: one session = done, 2+ = Over with the count, none or another sport = unmarked', () => {
    const out = autoDaysChecks([climb()], days, TODAY)
    expect(out.map((c) => [c.day, c.status ?? 'done', c.amount ?? null])).toEqual([
      ['2026-12-15', 'done', null],
      ['2026-12-16', 'over', 2],
    ])
    expect(out.every((c) => c.auto === 'sessions')).toBe(true)
    // Running: today counts as soon as the session is there.
    const run = autoDaysChecks([climb({ measureSport: 'run' })], days, TODAY)
    expect(run.map((c) => c.day)).toEqual(['2026-12-15', '2026-12-17'])
  })

  it('chat-reach: below the Minimo nothing, then Minimo, Pieno, Over; today marked once it reaches the Minimo', () => {
    const out = autoDaysChecks([chats()], days, TODAY)
    expect(out.map((c) => [c.day, c.status ?? 'done', c.amount ?? null])).toEqual([
      ['2026-12-16', 'floor', null],
      ['2026-12-17', 'over', 6],
    ])
    const marks = withAutomaticChecks([chats()], [], { autoDays: days }, TODAY)
    const states = habitDayStates(chats(), marks, activeDaysOf(marks), TODAY)
    expect(states.states.get('2026-12-15')).toBeUndefined()
    expect(states.states.get('2026-12-16')).toBe('floor')
    expect(states.states.get('2026-12-17')).toBe('over')
  })

  it('of the hand checks a rest day (pause) stays and wins over the sessions, and so does a tick today, not in Notion yet', () => {
    const hand = [check('a', '2026-12-17'), check('a', '2026-12-16', { status: 'skip' })]
    const out = withAutomaticChecks([climb()], hand, { autoDays: days }, TODAY)
    expect(out.filter((c) => !c.auto).map((c) => c.day)).toEqual(['2026-12-17', '2026-12-16'])
    expect(out.filter((c) => c.day === '2026-12-16')).toEqual([hand[1]])
  })
})

describe('forward only: a habit switched to sessions on 16/12 keeps its hand past', () => {
  // Habit A was ticked by hand from 01/12; on 16/12 the form switched it to Notion sessions.
  const byHand: HabitRules = { name: 'Habit A', direction: 'do', target: 3 }
  const switched: HabitRules = { ...byHand, measure: 'sessions', measureSport: 'climb' }
  const habit = withHistory(climb({ createdAt: created('2026-12-01') }), [version('a', '2026-12-16', switched, byHand)])

  it('is automatic from the switch day', () => {
    expect(isAutomaticOn(habit, '2026-12-15')).toBe(false)
    expect(isAutomaticOn(habit, '2026-12-16')).toBe(true)
    expect(automaticSince(habit, TODAY)).toBe('2026-12-16')
  })

  it('keeps the hand checks before it, then only the tick of today, and marks only from it', () => {
    const hand = [check('a', '2026-12-14'), check('a', '2026-12-15', { status: 'fail' }), check('a', '2026-12-17')]
    const out = withAutomaticChecks([habit], hand, { autoDays: days }, TODAY)
    expect(out.filter((c) => !c.auto).map((c) => c.day)).toEqual(['2026-12-14', '2026-12-15', '2026-12-17'])
    // 15/12 had a session in Notion, but it was before the switch: no mark.
    expect(out.filter((c) => c.auto).map((c) => [c.day, c.status ?? 'done'])).toEqual([['2026-12-16', 'over']])
  })
})

describe('words', () => {
  it("today's line: sessions so far, chats so far with the levels", () => {
    const data = { states: new Map(), slips: new Map(), appsByWeek: new Map(), autoDays: days }
    expect(automaticTodayLine(climb(), data, TODAY)).toBe('Oggi: ancora nessuna sessione in Notion.')
    expect(automaticTodayLine(climb({ measureSport: 'run' }), data, TODAY)).toBe('Oggi 1 sessione in Notion.')
    expect(automaticTodayLine(chats(), data, TODAY)).toBe('Oggi finora 6 persone (Minimo 2, Pieno 4).')
    // Nothing came from the Mac today: not a zero.
    const old = { ...data, autoDays: new Map([['2026-12-15', { reach: 3 }]]) }
    expect(automaticTodayLine(chats(), old, TODAY)).toBe('Oggi: dati non ancora arrivati dal Mac (dati al 15 dic).')
    expect(automaticTodayLine(climb(), { ...data, autoDays: new Map() }, TODAY)).toBe(
      'Oggi: dati non ancora arrivati dal Mac.',
    )
    expect(autoDaysLine(chats())).toContain('Minimo 2 persone, Pieno 4')
    expect(reachTotal(days, '2026-12-14', '2026-12-20')).toBe(9)
  })
})

describe('the form', () => {
  it('chats: Minimo in people, saved with the people unit; sessions: no Minimo needed', () => {
    const v = { ...newForm(TODAY, 'forever'), name: 'Habit B', measure: 'chat-reach' as const, measureMealMin: 4 }
    expect(levelsProblem(v)).toBe('Serve il Minimo: quante persone al giorno bastano (da 1 a 3).')
    expect(withLevels({ ...v, minimoMeal: 2 }).minimo).toEqual({ value: 2, unit: 'persone', scope: 'taps' })
    const s = { ...newForm(TODAY, 'forever'), name: 'Habit A', measure: 'sessions' as const, minimoMeal: 2 }
    expect(levelsProblem(s)).toBeNull()
    expect(withLevels(s).minimo).toBeUndefined()
    expect(toForm(chats({ measureMealMin: undefined }))).toMatchObject({ measureMealMin: 4, minimoMeal: 2 })
    expect(toForm(climb({ measureSport: 'run' })).measureSport).toBe('run')
  })
})

describe('a session ticked by hand before Notion sends its day (RV9)', () => {
  const NOW = '2027-01-08'
  const days = (d: Record<string, LifeAutoDayData>) => new Map(Object.entries(d))
  const run = (autoDays: ReadonlyMap<string, LifeAutoDayData>, checks: HabitCheck[]) =>
    withAutomaticChecks([climb()], checks, { autoDays }, NOW)
      .filter((c) => c.day >= '2027-01-04')
      .map((c) => `${c.day} ${c.status ?? 'done'}`)
      .sort()
  const old = days({ '2027-01-05': { climb: 0 } })

  it('counts from the last day the data carries, and today', () => {
    expect(isProvisionalDay(climb(), '2027-01-04', old, NOW)).toBe(false)
    expect(isProvisionalDay(climb(), '2027-01-05', old, NOW)).toBe(true)
    expect(isProvisionalDay(climb(), NOW, old, NOW)).toBe(true)
    expect(isProvisionalDay(climb(), '2027-01-09', old, NOW)).toBe(false)
    expect(isProvisionalDay(climb(), NOW, undefined, NOW)).toBe(true)
    expect(isProvisionalDay(chats(), NOW, undefined, NOW)).toBe(false)
  })
  it('the tick replaces "da verificare" on its day only', () => {
    expect(run(old, [check('a', '2027-01-06')])).toEqual([
      '2027-01-05 unverified',
      '2027-01-06 done',
      '2027-01-07 unverified',
    ])
  })
  it('the data wins once it covers the day: no session = no tick, a session = one mark', () => {
    const later = days({ '2027-01-07': { climb: 1 }, '2027-01-08': { climb: 0 } })
    expect(run(later, [check('a', '2027-01-06'), check('a', '2027-01-07')])).toEqual(['2027-01-07 done'])
  })
  it('only a plain tick: a hand "missed" is still ignored', () => {
    expect(run(old, [check('a', NOW, { status: 'fail' })])).toEqual([
      '2027-01-05 unverified',
      '2027-01-06 unverified',
      '2027-01-07 unverified',
    ])
  })
})
