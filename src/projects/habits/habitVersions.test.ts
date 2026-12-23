// HB-AUTO B/B2: a habit's rules change from the day of the change; the past keeps the rules valid then.
// Invented fixtures only ("Habit A", "App A").
import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, HabitRules, HabitVersion } from '../../lib/db'
import {
  attachHistory,
  cleanRules,
  habitAsOf,
  habitChangeLines,
  habitLog,
  habitsLog,
  periodChanges,
  planVersionWrite,
  rulesOf,
  sortVersions,
  withHistory,
  type VersionWrite,
} from './habitVersions'
import { activeDaysOf, habitDayStates } from './habitDayStates'
import { habitStats } from './habitStats'
import { buildRecap, judgedRules, recapPeriod } from './habitRecapData'
import { habitChangesText, toLifeHabit, weekHabitLine, habitsForJson } from '../life/model/habits'

const created = (day: string) => new Date(`${day}T12:00:00`).getTime()

const base: Habit = { id: 'h1', name: 'Habit A', emoji: '🅰️', createdAt: created('2026-11-02') }

const version = (validFrom: string, rules: HabitRules, before?: HabitRules, extra: Partial<HabitVersion> = {}) =>
  ({
    id: `v-${validFrom}`,
    habitId: 'h1',
    validFrom,
    kind: 'edit',
    rules,
    ...(before ? { before } : {}),
    changes: habitChangeLines(before, rules),
    source: 'form',
    createdAt: 1,
    updatedAt: 1,
    ...extra,
  }) as HabitVersion

describe('habitChangeLines', () => {
  it('writes plain Italian lines for the judged fields', () => {
    const before: HabitRules = {
      name: 'Habit A',
      direction: 'avoid',
      grace: 2,
      graceScope: 'day',
      measure: 'app-limits',
      measureLimits: [{ app: 'App A', minutes: 15 }],
    }
    const after: HabitRules = { ...before, grace: 4, measureLimits: [{ app: 'App A', minutes: 30 }] }
    expect(habitChangeLines(before, after)).toEqual([
      'Tolleranza: 2 → 4 estensioni al giorno',
      "Limite App A: 15' → 30'",
    ])
  })

  it('counts defaults as their value: writing perDay 1 or target 7 changes nothing', () => {
    expect(habitChangeLines({ name: 'Habit A' }, { name: 'Habit A', perDay: 1, target: 7, grace: 0 })).toEqual([])
  })
})

describe('planVersionWrite', () => {
  const write = (over: Partial<VersionWrite>): VersionWrite => ({
    habitId: 'h1',
    day: '2026-12-14',
    kind: 'edit',
    before: { grace: 2, direction: 'avoid' },
    after: { grace: 3, direction: 'avoid' },
    source: 'form',
    now: 10,
    newId: () => 'new',
    ...over,
  })

  it('writes nothing when nothing that judges the habit changed and there is no note', () => {
    expect(planVersionWrite(write({ after: { grace: 2, direction: 'avoid' } }))).toBeNull()
  })

  it('every save is its own row, also a change undone on the same day', () => {
    const [a, b] = [
      { grace: 2, direction: 'avoid' as const },
      { grace: 3, direction: 'avoid' as const },
    ]
    const first = planVersionWrite(write({ newId: () => 'z' }))!
    const undo = planVersionWrite(write({ before: b, after: a, now: 20, newId: () => 'a' }))!
    expect(first.changes).toEqual(['Tolleranza: 2 → 3 scivoloni a settimana'])
    expect(undo).toMatchObject({ id: 'a', before: b, changes: ['Tolleranza: 3 → 2 scivoloni a settimana'] })
    // The day is judged by its last row, the days before by the first row's `before`.
    const sorted = sortVersions([undo, first])
    expect(habitAsOf(base, sorted, '2026-12-14').grace).toBe(2)
    expect(habitAsOf(base, sortVersions([first]), '2026-12-13').grace).toBe(2)
    expect(habitLog(withHistory(base, sorted)).entries.map((e) => e.lines)).toEqual([
      undo.changes,
      first.changes,
      ['Creata'],
    ])
  })

  it('logs cycle, verdict, why and anchor changes, without applying them to the past', () => {
    const old: Habit = { ...base, kind: 'experiment', cycleEnd: '2027-01-03', why: 'x'.repeat(300) }
    const now: Habit = { ...base, kind: 'forever', verdict: 'stay', why: `${'x'.repeat(299)}y`, anchor: 'Dopo cena' }
    const plan = planVersionWrite(write({ before: rulesOf(old), after: rulesOf(now) }))
    const row = plan!
    expect(row.changes).toEqual([
      'Ciclo: esperimento → per sempre',
      'Fine ciclo: 03/01/2027 → —',
      'Verdetto: — → resta',
      `Perché: ${'x'.repeat(129)}… → ${'x'.repeat(129)}…`,
      'Ancora: — → Dopo cena',
    ])
    expect(habitAsOf(now, [row], '2026-12-13')).toMatchObject({ kind: 'forever', verdict: 'stay' })
    expect(cleanRules(row.rules)).toEqual(row.rules)
  })
})

describe('habitLog', () => {
  it('a habit older than the history still shows its creation and archiving', () => {
    const { entries, partial } = habitLog({ ...base, archivedAt: created('2026-11-20') })
    expect(partial).toBe(true)
    expect(entries.map((e) => [e.day, e.lines])).toEqual([
      ['2026-11-20', ['Archiviata']],
      ['2026-11-02', ['Creata']],
    ])
  })

  it('all the habits together: by day, newest first, each row with its habit', () => {
    const b: Habit = { ...base, id: 'h2', name: 'Habit B', createdAt: created('2026-12-14') }
    const a = withHistory(base, [version('2026-12-14', { target: 3 }, { target: 2 }, { createdAt: b.createdAt + 1 })])
    const { days, partial } = habitsLog([a, b])
    expect(partial).toBe(true)
    expect(days.map((d) => [d.day, d.rows.map((r) => `${r.habit.name}: ${r.entry.lines.join()}`)])).toEqual([
      ['2026-12-14', ['Habit A: Volte a settimana: 2 → 3', 'Habit B: Creata']],
      ['2026-11-02', ['Habit A: Creata']],
    ])
  })

  it('shows the long texts whole and does not repeat a recorded creation', () => {
    const [w1, w2] = ['x'.repeat(300), 'y'.repeat(300)]
    const rows = [
      version('2026-11-02', { why: w1 }, undefined, { kind: 'create', changes: ['Creata'] }),
      version('2026-12-14', { why: w2 }, { why: w1 }),
    ]
    const { entries, partial } = habitLog(withHistory(base, rows))
    expect(partial).toBe(false)
    expect(entries.map((e) => e.lines)).toEqual([[`Perché: ${w1} → ${w2}`], ['Creata']])
  })
})

describe('habitAsOf', () => {
  const versions = sortVersions([version('2026-12-09', { grace: 4 }, { grace: 1 })])

  it('before the first version: its before; from it on: its rules; no version: the habit itself', () => {
    const h: Habit = { ...base, grace: 4 }
    expect(habitAsOf(h, versions, '2026-12-08').grace).toBe(1)
    expect(habitAsOf(h, versions, '2026-12-09').grace).toBe(4)
    expect(habitAsOf(h, [], '2026-12-08')).toBe(h)
    expect(habitAsOf(h, undefined, '2026-12-08')).toBe(h)
  })
})

describe('days judged by their own rules', () => {
  it('a day before the change keeps the old daily grace, a day after uses the new one', () => {
    const now: Habit = { ...base, direction: 'avoid', graceScope: 'day', grace: 3 }
    const [h] = attachHistory(
      [now],
      [version('2026-12-10', rulesOf(now), { direction: 'avoid', graceScope: 'day', grace: 1 })],
    )
    const slip = (day: string): HabitCheck => ({ id: day, habitId: 'h1', day, createdAt: 1, status: 'fail', count: 2 })
    const checks = [slip('2026-12-09'), slip('2026-12-10')]
    const d = habitDayStates(h!, checks, activeDaysOf(checks), '2026-12-11')
    expect(d.states.get('2026-12-09')).toBe('fail') // 2 slips, grace 1 then
    expect(d.states.get('2026-12-10')).toBe('floor') // 2 slips, grace 3 from the change
    // Without history every day reads today's grace: both within it.
    const plain = habitDayStates(now, checks, activeDaysOf(checks), '2026-12-11')
    expect(plain.states.get('2026-12-09')).toBe('floor')
  })
})

describe('weeks judged by their Monday', () => {
  // A weekly habit (3 times a week), raised to 5 on Wednesday 2026-12-09.
  const now: Habit = { ...base, createdAt: created('2026-12-07'), target: 5 }
  const [h] = attachHistory([now], [version('2026-12-09', { target: 5 }, { target: 3 })])
  const done = (days: string[]) => new Map(days.map((d) => [d, 'done' as const]))
  const states = done(['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-14', '2026-12-15', '2026-12-16'])
  const all = new Map([['h1', states]])

  it('a Wednesday change does not touch its own week: that week keeps the Monday target', () => {
    const [week] = buildRecap([h!], all, new Map(), recapPeriod('week', '2026-12-07'), '2026-12-20')
    expect(week).toMatchObject({ expected: 3, done: 3, hit: true })
    expect(judgedRules(week!).target).toBe(3)
    const [next] = buildRecap([h!], all, new Map(), recapPeriod('week', '2026-12-14'), '2026-12-20')
    expect(next).toMatchObject({ expected: 5, done: 3, hit: false })
    expect(judgedRules(next!).target).toBe(5)
  })

  it('the stats read each week by its Monday too', () => {
    const s = habitStats(h!, states, '2026-12-20')
    expect(s.target).toBe(5)
    expect(s.lastWeeks.at(-1)).toMatchObject({ start: '2026-12-07', done: 3, expected: 3, hit: true })
    expect(s.week).toMatchObject({ start: '2026-12-14', expected: 5, hit: false })
  })

  it('a month judges each week by its Monday: every stretch must hold', () => {
    const month = recapPeriod('month', '2026-12-01')
    // Without history: one target (5) over the elapsed days of the month.
    const [plain] = buildRecap([now], all, new Map(), month, '2026-12-20')
    expect(plain).toMatchObject({ expected: 10, done: 6, hit: false })
    // With history: the week of 7/12 at 3 (held), the week of 14/12 at 5 (3 done: missed).
    const [split] = buildRecap([h!], all, new Map(), month, '2026-12-20')
    expect(split).toMatchObject({ expected: 8, done: 6, hit: false })
    // A month where every stretch holds is hit.
    const full = done([...states.keys(), '2026-12-17', '2026-12-18'])
    const [ok] = buildRecap([h!], new Map([['h1', full]]), new Map(), month, '2026-12-20')
    expect(ok!.hit).toBe(true)
  })
})

describe('exports: "Modifiche:"', () => {
  it('lists the changes of the period, one line per habit, and in the JSON', () => {
    const [h] = attachHistory(
      [{ ...base, direction: 'avoid' as const, grace: 4 }],
      [
        version('2026-12-15', { direction: 'avoid', grace: 4 }, { direction: 'avoid', grace: 2 }, { note: 'test' }),
        version('2026-11-01', { direction: 'avoid', grace: 2 }, { direction: 'avoid', grace: 1 }),
      ],
    )
    const changes = periodChanges(h!, '2026-12-14', '2026-12-20')
    expect(habitChangesText(changes)).toBe('Modifiche: 15/12 Tolleranza: 2 → 4 scivoloni a settimana (nota: test)')
    const [row] = buildRecap([h!], new Map(), new Map(), recapPeriod('week', '2026-12-14'), '2026-12-20')
    const life = { ...toLifeHabit(row!), changes }
    expect(weekHabitLine(life)).toContain('\n  - Modifiche: 15/12 Tolleranza: 2 → 4 scivoloni a settimana')
    expect(habitsForJson([life])[0]).toMatchObject({ changes: [{ day: '2026-12-15', note: 'test' }] })
    expect(habitChangesText([])).toBe('')
  })
})
