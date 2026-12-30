import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, LifeScreenDayData } from '../../lib/db'
import { addDays } from '../../lib/dates'
import { habitDaysMaps } from './habitDayStates'
import { withAutomaticChecks } from './habitAppLimitsDays'
import { calendarMonth, chipText } from './habitCalendarData'
import { withScreen } from './habitMeasure'
import { buildRecap, recapPeriod } from './habitRecapData'

// RV8: the rules changed on Monday 4/1/2027 (habitJudge.ts NEW_RULES_FROM); every week before it keeps the
// verdict it had. These strings were written by the code of before the change: never update them. Made-up habits.

const at = (day: string) => new Date(`${day}T12:00:00`).getTime()
const habit = (id: string, extra: Partial<Habit> = {}): Habit =>
  ({ id, name: id, emoji: '🧪', createdAt: at('2026-11-02'), ...extra }) as Habit
let n = 0
const check = (habitId: string, day: string, extra: Partial<HabitCheck> = {}): HabitCheck => ({
  id: `c${n++}`,
  habitId,
  day,
  createdAt: 0,
  ...extra,
})
const from = (monday: string, offsets: number[]) => offsets.map((i) => addDays(monday, i))
const W = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'] as const

const limits: Partial<Habit> = {
  direction: 'avoid',
  measure: 'app-limits',
  measureLimits: [{ app: 'App A', minutes: 30 }],
}
const habits: Habit[] = [
  habit('daily'),
  habit('weekly3', { target: 3, minimo: { value: 2, unit: 'giorni', scope: 'week' } }),
  habit('bornThursday', { target: 5, createdAt: at('2026-12-10') }),
  habit('planned', { kind: 'experiment', cycleStart: '2026-12-14', createdAt: at('2026-12-01') }),
  habit('paused', { target: 3 }),
  habit('avoidWeek', { direction: 'avoid', grace: 2, graceScope: 'week' }),
  habit('avoidDay', { direction: 'avoid', grace: 2, graceScope: 'day' }),
  habit('appsWeek', { ...limits, grace: 4, graceScope: 'week' }),
  habit('appsDay', { ...limits, grace: 4, graceScope: 'day' }),
  habit('climb', { target: 2, measure: 'sessions', measureSport: 'climb' }),
  habit('chats', { measure: 'chat-reach', measureMealMin: 2 }),
]
const stored: HabitCheck[] = [
  ...W.slice(0, 4).flatMap((w) => from(w, [0, 1, 2, 3, 4, 5, 6]).map((d) => check('daily', d))),
  check('daily', '2026-12-28'),
  ...from(W[0], [0, 2, 4]).map((d) => check('weekly3', d)),
  ...from(W[1], [0, 2]).map((d) => check('weekly3', d)),
  ...from(W[2], [0]).map((d) => check('weekly3', d)),
  ...from(W[3], [0, 1, 2]).map((d) => check('weekly3', d, { status: 'floor' })),
  ...from(W[1], [3, 4, 5]).map((d) => check('bornThursday', d)),
  ...from(W[2], [0, 1, 2, 3]).map((d) => check('planned', d)),
  ...from(W[1], [0, 1, 2, 3, 4, 5, 6]).map((d) => check('paused', d, { status: 'skip' })),
  ...from(W[2], [0, 1, 2, 3, 4]).map((d) => check('paused', d, { status: 'skip' })),
  ...from(W[0], [1, 3]).map((d) => check('avoidWeek', d, { status: 'fail', count: 3 })),
  ...from(W[1], [1, 3, 5]).map((d) => check('avoidWeek', d, { status: 'fail' })),
  check('avoidDay', addDays(W[0], 1), { status: 'fail', count: 2 }),
  check('avoidDay', addDays(W[1], 1), { status: 'fail', count: 3 }),
  ...from(W[3], [0, 1]).map((d) => check('appsWeek', d, { status: 'skip' })),
]
const minutes = (m: number, partial = false): LifeScreenDayData =>
  ({ partial, apps: { iphone: { 'App A': m * 60 } } }) as never
const screen = new Map<string, LifeScreenDayData>([
  // One heavy day (8 extensions), the rest clean; W52 with a gap and paused days; W53 only Monday.
  ...from(W[2], [0, 1, 2, 3, 4, 5, 6]).map((d, i) => [d, minutes(i === 2 ? 150 : 20)] as const),
  ...from(W[3], [0, 1, 2, 4, 5, 6]).map((d, i) => [d, minutes(i === 0 ? 150 : 45)] as const),
  [W[4], minutes(20)],
])
const autoDays = new Map([
  [W[2], { climb: 1, run: 0, reach: 3 }],
  [addDays(W[2], 3), { climb: 1, run: 0, reach: 0 }],
  [W[3], { climb: 0, run: 0, reach: 2 }],
])

function lines(today: string): string[] {
  const checks = withAutomaticChecks(habits, stored, { screen, autoDays }, today)
  const m = habitDaysMaps(habits, checks, today)
  const apps = withScreen(new Map(), screen)
  const text = (kind: 'week' | 'month', anchor: string) =>
    buildRecap(habits, m.states, m.notes, recapPeriod(kind, anchor), today, m.counts, m.slips, apps, m.amounts).map(
      (r) => {
        const chip =
          kind === 'week' && anchor >= '2026-12-01'
            ? calendarMonth({
                habit: r.habit,
                states: m.states.get(r.habit.id)!,
                storedDays: new Set(),
                slips: m.slips.get(r.habit.id),
                apps,
                month: anchor.slice(0, 7),
                today,
              }).find((w) => w.week === anchor)?.chip
            : undefined
        const verdict = r.hit === null ? '-' : r.atMinimo ? 'min' : r.hit ? 'hit' : 'miss'
        return `${anchor.slice(5)} ${r.habit.id} ${r.done}/${r.expected} rest ${r.skip} fail ${r.fail} empty ${r.empty} ${verdict}${chip ? ` [${chipText(chip)}]` : ''}`
      },
    )
  return [...W.flatMap((w) => text('week', w)), ...text('month', '2026-12-01')]
}

describe('weeks before 4/1/2027 keep their verdicts', () => {
  it('seen on 30/12/2026, the week still running', () => {
    expect(lines('2026-12-30')).toMatchInlineSnapshot(`
      [
        "11-30 daily 7/7 rest 0 fail 0 empty 0 hit",
        "11-30 weekly3 3/3 rest 0 fail 0 empty 4 hit",
        "11-30 bornThursday 0/0 rest 0 fail 0 empty 0 -",
        "11-30 planned 0/6 rest 0 fail 0 empty 6 miss",
        "11-30 paused 0/3 rest 0 fail 0 empty 7 miss",
        "11-30 avoidWeek 5/7 rest 0 fail 2 empty 0 min",
        "11-30 avoidDay 7/7 rest 0 fail 0 empty 0 hit",
        "11-30 appsWeek 7/7 rest 0 fail 0 empty 0 -",
        "11-30 appsDay 7/7 rest 0 fail 0 empty 0 -",
        "11-30 climb 0/2 rest 0 fail 0 empty 7 miss",
        "11-30 chats 0/7 rest 0 fail 0 empty 7 miss",
        "12-07 daily 7/7 rest 0 fail 0 empty 0 hit [7/7 ✅]",
        "12-07 weekly3 2/3 rest 0 fail 0 empty 5 min [2/3 🌱]",
        "12-07 bornThursday 3/3 rest 0 fail 0 empty 1 hit [3/3 ✅]",
        "12-07 planned 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-07 paused 0/0 rest 7 fail 0 empty 0 -",
        "12-07 avoidWeek 4/7 rest 0 fail 3 empty 0 miss [3/2 ✕]",
        "12-07 avoidDay 6/7 rest 0 fail 1 empty 0 miss [1 ✕]",
        "12-07 appsWeek 7/7 rest 0 fail 0 empty 0 - [?]",
        "12-07 appsDay 7/7 rest 0 fail 0 empty 0 - [?]",
        "12-07 climb 0/2 rest 0 fail 0 empty 7 miss [0/2 ✕]",
        "12-07 chats 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-14 daily 7/7 rest 0 fail 0 empty 0 hit [7/7 ✅]",
        "12-14 weekly3 1/3 rest 0 fail 0 empty 6 miss [1/3 ✕]",
        "12-14 bornThursday 0/5 rest 0 fail 0 empty 7 miss [0/5 ✕]",
        "12-14 planned 4/7 rest 0 fail 0 empty 3 miss [4/7 ✕]",
        "12-14 paused 0/2 rest 5 fail 0 empty 2 miss [0/2 ✕]",
        "12-14 avoidWeek 7/7 rest 0 fail 0 empty 0 hit [0/2 ✅]",
        "12-14 avoidDay 7/7 rest 0 fail 0 empty 0 hit [✓]",
        "12-14 appsWeek 6/7 rest 0 fail 1 empty 0 min [🌱]",
        "12-14 appsDay 6/7 rest 0 fail 1 empty 0 miss [≥8 ✕]",
        "12-14 climb 2/2 rest 0 fail 0 empty 5 hit [2/2 ✅]",
        "12-14 chats 1/7 rest 0 fail 0 empty 6 miss [1/7 ✕]",
        "12-21 daily 7/7 rest 0 fail 0 empty 0 hit [7/7 ✅]",
        "12-21 weekly3 1.5/3 rest 0 fail 0 empty 4 miss [1,5/3 ✕]",
        "12-21 bornThursday 0/5 rest 0 fail 0 empty 7 miss [0/5 ✕]",
        "12-21 planned 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-21 paused 0/3 rest 0 fail 0 empty 7 miss [0/3 ✕]",
        "12-21 avoidWeek 7/7 rest 0 fail 0 empty 0 hit [0/2 ✅]",
        "12-21 avoidDay 7/7 rest 0 fail 0 empty 0 hit [✓]",
        "12-21 appsWeek 0/5 rest 2 fail 4 empty 1 miss [≥13 ✕]",
        "12-21 appsDay 5/7 rest 0 fail 1 empty 1 miss [≥13 ✕]",
        "12-21 climb 0/2 rest 0 fail 0 empty 7 miss [0/2 ✕]",
        "12-21 chats 1/7 rest 0 fail 0 empty 6 miss [1/7 ✕]",
        "12-28 daily 1/3 rest 0 fail 0 empty 2 miss [1/7]",
        "12-28 weekly3 0/1 rest 0 fail 0 empty 3 miss [0/3]",
        "12-28 bornThursday 0/2 rest 0 fail 0 empty 3 miss [0/5]",
        "12-28 planned 0/3 rest 0 fail 0 empty 3 miss [0/7]",
        "12-28 paused 0/1 rest 0 fail 0 empty 3 miss [0/3]",
        "12-28 avoidWeek 2/3 rest 0 fail 0 empty 1 hit [0/2]",
        "12-28 avoidDay 2/3 rest 0 fail 0 empty 1 hit [✓]",
        "12-28 appsWeek 1/3 rest 0 fail 0 empty 2 hit [✓]",
        "12-28 appsDay 1/3 rest 0 fail 0 empty 2 hit [✓]",
        "12-28 climb 0/1 rest 0 fail 0 empty 3 miss [0/2]",
        "12-28 chats 0/3 rest 0 fail 0 empty 3 miss [0/7]",
        "12-01 daily 28/30 rest 0 fail 0 empty 2 miss",
        "12-01 weekly3 6.5/13 rest 0 fail 0 empty 22 miss",
        "12-01 bornThursday 3/15 rest 0 fail 0 empty 18 miss",
        "12-01 planned 4/30 rest 0 fail 0 empty 26 miss",
        "12-01 paused 0/13 rest 12 fail 0 empty 18 miss",
        "12-01 avoidWeek 24/30 rest 0 fail 5 empty 1 miss",
        "12-01 avoidDay 28/30 rest 0 fail 1 empty 1 miss",
        "12-01 appsWeek 20/28 rest 2 fail 5 empty 3 miss",
        "12-01 appsDay 25/30 rest 0 fail 2 empty 3 miss",
        "12-01 climb 2/9 rest 0 fail 0 empty 28 miss",
        "12-01 chats 2/30 rest 0 fail 0 empty 28 miss",
      ]
    `)
  })
  it('seen later, once the new rules are on', () => {
    expect(lines('2027-01-20')).toMatchInlineSnapshot(`
      [
        "11-30 daily 7/7 rest 0 fail 0 empty 0 hit",
        "11-30 weekly3 3/3 rest 0 fail 0 empty 4 hit",
        "11-30 bornThursday 0/0 rest 0 fail 0 empty 0 -",
        "11-30 planned 0/6 rest 0 fail 0 empty 6 miss",
        "11-30 paused 0/3 rest 0 fail 0 empty 7 miss",
        "11-30 avoidWeek 5/7 rest 0 fail 2 empty 0 min",
        "11-30 avoidDay 7/7 rest 0 fail 0 empty 0 hit",
        "11-30 appsWeek 7/7 rest 0 fail 0 empty 0 -",
        "11-30 appsDay 7/7 rest 0 fail 0 empty 0 -",
        "11-30 climb 0/2 rest 0 fail 0 empty 7 miss",
        "11-30 chats 0/7 rest 0 fail 0 empty 7 miss",
        "12-07 daily 7/7 rest 0 fail 0 empty 0 hit [7/7 ✅]",
        "12-07 weekly3 2/3 rest 0 fail 0 empty 5 min [2/3 🌱]",
        "12-07 bornThursday 3/3 rest 0 fail 0 empty 1 hit [3/3 ✅]",
        "12-07 planned 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-07 paused 0/0 rest 7 fail 0 empty 0 -",
        "12-07 avoidWeek 4/7 rest 0 fail 3 empty 0 miss [3/2 ✕]",
        "12-07 avoidDay 6/7 rest 0 fail 1 empty 0 miss [1 ✕]",
        "12-07 appsWeek 7/7 rest 0 fail 0 empty 0 - [?]",
        "12-07 appsDay 7/7 rest 0 fail 0 empty 0 - [?]",
        "12-07 climb 0/2 rest 0 fail 0 empty 7 miss [0/2 ✕]",
        "12-07 chats 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-14 daily 7/7 rest 0 fail 0 empty 0 hit [7/7 ✅]",
        "12-14 weekly3 1/3 rest 0 fail 0 empty 6 miss [1/3 ✕]",
        "12-14 bornThursday 0/5 rest 0 fail 0 empty 7 miss [0/5 ✕]",
        "12-14 planned 4/7 rest 0 fail 0 empty 3 miss [4/7 ✕]",
        "12-14 paused 0/2 rest 5 fail 0 empty 2 miss [0/2 ✕]",
        "12-14 avoidWeek 7/7 rest 0 fail 0 empty 0 hit [0/2 ✅]",
        "12-14 avoidDay 7/7 rest 0 fail 0 empty 0 hit [✓]",
        "12-14 appsWeek 6/7 rest 0 fail 1 empty 0 min [🌱]",
        "12-14 appsDay 6/7 rest 0 fail 1 empty 0 miss [≥8 ✕]",
        "12-14 climb 2/2 rest 0 fail 0 empty 5 hit [2/2 ✅]",
        "12-14 chats 1/7 rest 0 fail 0 empty 6 miss [1/7 ✕]",
        "12-21 daily 7/7 rest 0 fail 0 empty 0 hit [7/7 ✅]",
        "12-21 weekly3 1.5/3 rest 0 fail 0 empty 4 miss [1,5/3 ✕]",
        "12-21 bornThursday 0/5 rest 0 fail 0 empty 7 miss [0/5 ✕]",
        "12-21 planned 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-21 paused 0/3 rest 0 fail 0 empty 7 miss [0/3 ✕]",
        "12-21 avoidWeek 7/7 rest 0 fail 0 empty 0 hit [0/2 ✅]",
        "12-21 avoidDay 7/7 rest 0 fail 0 empty 0 hit [✓]",
        "12-21 appsWeek 0/5 rest 2 fail 4 empty 1 miss [≥13 ✕]",
        "12-21 appsDay 5/7 rest 0 fail 1 empty 1 miss [≥13 ✕]",
        "12-21 climb 0/2 rest 0 fail 0 empty 7 miss [0/2 ✕]",
        "12-21 chats 1/7 rest 0 fail 0 empty 6 miss [1/7 ✕]",
        "12-28 daily 1/7 rest 0 fail 0 empty 6 miss [1/7 ✕]",
        "12-28 weekly3 0/3 rest 0 fail 0 empty 7 miss [0/3 ✕]",
        "12-28 bornThursday 0/5 rest 0 fail 0 empty 7 miss [0/5 ✕]",
        "12-28 planned 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-28 paused 0/3 rest 0 fail 0 empty 7 miss [0/3 ✕]",
        "12-28 avoidWeek 1/7 rest 0 fail 0 empty 6 hit [0/2 ✅]",
        "12-28 avoidDay 1/7 rest 0 fail 0 empty 6 hit [✓]",
        "12-28 appsWeek 1/7 rest 0 fail 0 empty 6 hit [✓]",
        "12-28 appsDay 1/7 rest 0 fail 0 empty 6 hit [✓]",
        "12-28 climb 0/2 rest 0 fail 0 empty 7 miss [0/2 ✕]",
        "12-28 chats 0/7 rest 0 fail 0 empty 7 miss [0/7 ✕]",
        "12-01 daily 28/31 rest 0 fail 0 empty 3 miss",
        "12-01 weekly3 6.5/13 rest 0 fail 0 empty 23 miss",
        "12-01 bornThursday 3/16 rest 0 fail 0 empty 19 miss",
        "12-01 planned 4/31 rest 0 fail 0 empty 27 miss",
        "12-01 paused 0/13 rest 12 fail 0 empty 19 miss",
        "12-01 avoidWeek 23/31 rest 0 fail 5 empty 3 miss",
        "12-01 avoidDay 27/31 rest 0 fail 1 empty 3 miss",
        "12-01 appsWeek 20/29 rest 2 fail 5 empty 4 miss",
        "12-01 appsDay 25/31 rest 0 fail 2 empty 4 miss",
        "12-01 climb 2/9 rest 0 fail 0 empty 29 miss",
        "12-01 chats 2/31 rest 0 fail 0 empty 29 miss",
      ]
    `)
  })
})
