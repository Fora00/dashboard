// HB-AUTO B/B2: a habit's rules change from the day of the change; the past keeps the rules valid then.
// Invented fixtures only ("Habit A", "App A").
import { describe, expect, it } from 'vitest'
import type { Habit, HabitCheck, HabitRules, HabitVersion } from '../../lib/db'
import {
  attachHistory,
  habitAsOf,
  habitChangeLines,
  habitOn,
  historyOf,
  periodChanges,
  planVersionWrite,
  rulesOf,
  sortVersions,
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

  it('says how the habit is checked, and lists added and removed limits', () => {
    const before: HabitRules = { direction: 'avoid', grace: 1 }
    const after: HabitRules = {
      direction: 'avoid',
      grace: 1,
      measure: 'app-limits',
      measureLimits: [{ app: 'App B', minutes: 20 }],
    }
    expect(habitChangeLines(before, after)).toEqual([
      'Spunta: a mano → automatica (minuti misurati)',
      'Tolleranza: 1 scivolone a settimana → 1 estensione a settimana',
      "Limite App B: — → 20'",
    ])
    expect(habitChangeLines(after, before)).toContain("Limite App B: 20' → tolto")
  })

  it('counts defaults as their value: writing perDay 1 or target 7 changes nothing', () => {
    expect(habitChangeLines({ name: 'Habit A' }, { name: 'Habit A', perDay: 1, target: 7, grace: 0 })).toEqual([])
  })

  it('covers name, target, levels and words', () => {
    const lines = habitChangeLines(
      { name: 'Habit A', target: 3, minimo: { value: 1, unit: 'giorni', scope: 'week' }, floor: 'poco' },
      { name: 'Habit B', target: 5, minimo: { value: 2, unit: 'giorni', scope: 'week' }, floor: 'un po’' },
    )
    expect(lines).toEqual([
      'Nome: Habit A → Habit B',
      'Volte a settimana: 3 → 5',
      'Minimo: 1 giorno a settimana → 2 giorni a settimana',
      'Minimo (parole): poco → un po’',
    ])
  })
})

describe('planVersionWrite (same-day merge)', () => {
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
    expect(planVersionWrite([], write({ after: { grace: 2, direction: 'avoid' } }))).toBeNull()
  })

  it('a second edit on the same day merges: rules = latest, lines from the first before to the last after', () => {
    const first = planVersionWrite([], write({}))
    expect(first && 'put' in first && first.put.changes).toEqual(['Tolleranza: 2 → 3 scivoloni a settimana'])
    const row = (first as { put: HabitVersion }).put
    const second = planVersionWrite(
      [row],
      write({ before: { grace: 3, direction: 'avoid' }, after: { grace: 4, direction: 'avoid' }, now: 20 }),
    )
    expect(second).toMatchObject({
      put: {
        id: 'new',
        rules: { grace: 4 },
        before: { grace: 2 },
        changes: ['Tolleranza: 2 → 4 scivoloni a settimana'],
      },
    })
    expect((second as { put: HabitVersion }).put.updatedAt).toBe(20)
  })

  it('a change set back to the original drops out; nothing left removes the row', () => {
    const row = (planVersionWrite([], write({})) as { put: HabitVersion }).put
    expect(
      planVersionWrite(
        [row],
        write({ before: { grace: 3, direction: 'avoid' }, after: { grace: 2, direction: 'avoid' } }),
      ),
    ).toEqual({ remove: 'new' })
  })

  it('a note alone is kept as a note row; an edit on the creation day is its own row', () => {
    expect(planVersionWrite([], write({ after: { grace: 2, direction: 'avoid' }, note: 'perché sì' }))).toMatchObject({
      put: { kind: 'note', changes: [], note: 'perché sì' },
    })
    const create = (planVersionWrite([], write({ kind: 'create', before: null })) as { put: HabitVersion }).put
    expect(create).toMatchObject({ kind: 'create', changes: ['Creata'] })
    expect(create.before).toBeUndefined()
    expect(
      planVersionWrite([create], write({ after: { grace: 5, direction: 'avoid' }, newId: () => 'edit' })),
    ).toMatchObject({
      put: { id: 'edit', kind: 'edit', rules: { grace: 5 }, changes: ['Tolleranza: 2 → 5 scivoloni a settimana'] },
    })
  })

  it('archive and unarchive always write their own row', () => {
    expect(planVersionWrite([], write({ kind: 'archive', after: { grace: 2 } }))).toMatchObject({
      put: { kind: 'archive', changes: ['Archiviata'] },
    })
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

  it('keeps name and emoji of today; a create version judges the days before it too', () => {
    const h: Habit = { ...base, name: 'Habit B', grace: 4 }
    const v = sortVersions([version('2026-12-09', { name: 'Habit A', grace: 3 }, undefined, { kind: 'create' })])
    expect(habitAsOf(h, v, '2026-12-01')).toMatchObject({ name: 'Habit B', grace: 3 })
  })

  it('attachHistory travels with the habit object, and is never stored or serialized', () => {
    const [h] = attachHistory([base], [version('2026-12-09', { grace: 4 }, { grace: 1 })])
    expect(historyOf(h!)).toHaveLength(1)
    expect(historyOf({ ...h! })).toHaveLength(1)
    expect(JSON.parse(JSON.stringify(h))).toEqual(base)
    expect(habitOn(h!, '2026-12-01').grace).toBe(1)
    expect(habitOn(h!, '2026-12-01')).toBe(habitOn(h!, '2026-12-05'))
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

  it('the week export carries the rules of its Monday', () => {
    const [h] = attachHistory(
      [{ ...base, direction: 'avoid' as const, grace: 4 }],
      [version('2026-12-16', { direction: 'avoid', grace: 4 }, { direction: 'avoid', grace: 2 })],
    )
    const [row] = buildRecap([h!], new Map(), new Map(), recapPeriod('week', '2026-12-14'), '2026-12-20')
    expect(toLifeHabit(row!)).toMatchObject({ name: 'Habit A', grace: 2 })
  })
})
