import { describe, expect, it } from 'vitest'
import type { Habit } from '../../lib/db'
import { FIXTURE } from './habitsPlan.fixture'
import {
  decodeHabitsParam,
  encodeHabitsLink,
  habitsImportView,
  habitsImportWrites,
  parseHabitsPlanJson,
  planHabitsImport,
  type HabitsPlan,
} from './habitsPlan'

const others: Habit[] = [
  { id: 'h-other-1', name: 'Habit test other 1', emoji: '💧', createdAt: 2 },
  { id: 'h-other-2', name: 'Habit test other 2', emoji: '🚶', createdAt: 3, kind: 'forever' },
]

// Habits import link (EN4), pure part: validation, link round trip, match by
// name, merge on update. Made-up habits only (no personal text in the repo).

const existing = (over: Partial<Habit> = {}): Habit => ({
  id: 'h-existing',
  name: 'Habit test existing',
  emoji: '📓',
  createdAt: 1,
  anchor: 'test anchor old',
  why: 'test why kept',
  target: 7,
  ...over,
})
function plan(json: unknown = FIXTURE): HabitsPlan {
  const r = parseHabitsPlanJson(JSON.stringify(json))
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r.plan
}
function errorsOf(json: unknown): string[] {
  const r = parseHabitsPlanJson(JSON.stringify(json))
  return r.ok ? [] : r.errors
}
const withRow = (row: Record<string, unknown>) => ({ habits: [row] })

describe('parseHabitsPlanJson', () => {
  it('rejects an unknown engine', () => {
    expect(errorsOf(withRow({ name: 'Habit test X', emoji: '✅', engine: 'spirit' }))).toEqual([
      expect.stringMatching(/engine must be one of physical-health, emotions/),
    ])
  })

  it('rejects bad shapes: not JSON, no habits, duplicate names, a missing name', () => {
    expect(parseHabitsPlanJson('{')).toEqual({ ok: false, errors: ['Not valid JSON'] })
    expect(errorsOf({ habits: [] })).toEqual(['habits is empty'])
    expect(errorsOf([])).toEqual(['The plan must be an object with a "habits" array'])
    expect(errorsOf({ habits: [{ name: 'Habit test X' }, { name: ' habit TEST x ' }] })).toEqual([
      expect.stringMatching(/are the same habit/),
    ])
    expect(errorsOf(withRow({ emoji: '✅' }))).toEqual(['habits[0].name is required'])
  })

  it('accepts the fixture and keeps only the fields present', () => {
    const p = plan()
    expect(p.asOf).toBe('2026-11-02')
    expect(p.habits).toHaveLength(4)
    expect(p.habits[3]).toEqual({
      name: 'habit test existing',
      engine: 'emotions',
      anchor: 'test anchor new',
      floor: 'test floor new',
    })
  })

  it('rejects a name that is too long instead of clipping it', () => {
    expect(errorsOf(withRow({ name: 'x'.repeat(301), emoji: '✅' }))).toEqual([
      expect.stringMatching(/name is too long \(301 characters, max 300\)/),
    ])
    expect(errorsOf(withRow({ name: 'x'.repeat(300), emoji: '✅' }))).toEqual([])
  })

  it('rejects cycleEnd before cycleStart', () => {
    expect(
      errorsOf(withRow({ name: 'Habit test X', emoji: '✅', cycleStart: '2026-11-10', cycleEnd: '2026-11-02' })),
    ).toEqual([expect.stringMatching(/cycleEnd \(2026-11-02\) is before cycleStart \(2026-11-10\)/)])
  })
})

describe('link', () => {
  it('encode → decode → parse gives back the same plan (emoji and accents survive)', () => {
    const p = plan({ habits: [...FIXTURE.habits, { name: 'Habit test è ü', emoji: '🤝' }] })
    const link = encodeHabitsLink(p, 'https://example.test/')
    expect(link.startsWith('https://example.test/#/habits/import?d=')).toBe(true)
    const d = new URL(link.replace('#/habits/import', '')).searchParams.get('d')!
    const decoded = decodeHabitsParam(d)
    if (!decoded.ok) throw new Error(decoded.errors.join('\n'))
    expect(plan(JSON.parse(decoded.text))).toEqual(p)
  })

  it('a damaged parameter is reported, not thrown', () => {
    expect(decodeHabitsParam('not base64!').ok).toBe(false)
  })
})

describe('planHabitsImport', () => {
  it('merge on update: fields absent from the plan are kept, emoji kept when absent', () => {
    const rows = planHabitsImport(plan(), [existing()])
    const upd = rows[3]
    if (upd?.kind !== 'update') throw new Error('expected an update')
    expect(upd.emoji).toBe('📓')
    expect(upd.habit.id).toBe('h-existing')
    expect(upd.details).toEqual({
      engine: 'emotions',
      anchor: 'test anchor new',
      floor: 'test floor new',
      why: 'test why kept',
      target: 7,
    })
  })

  it('null or "" clears a field on update', () => {
    const rows = planHabitsImport(plan(withRow({ name: 'Habit test existing', why: null, anchor: '' })), [existing()])
    const upd = rows[0]
    if (upd?.kind !== 'update') throw new Error('expected an update')
    expect(upd.details).toEqual({ target: 7 })
  })

  it('a new habit without an emoji is invalid', () => {
    const rows = planHabitsImport(plan(withRow({ name: 'Habit test no emoji', target: 3 })), [])
    expect(rows[0]).toEqual({
      kind: 'invalid',
      key: 'habit test no emoji',
      name: 'Habit test no emoji',
      errors: ['A new habit needs an emoji'],
    })
  })

  it('an update whose merged cycle would end before it starts is invalid', () => {
    const h = existing({ cycleStart: '2026-11-10', cycleEnd: '2026-12-10' })
    const rows = planHabitsImport(plan(withRow({ name: 'Habit test existing', cycleEnd: '2026-11-01' })), [h])
    expect(rows[0]?.kind).toBe('invalid')
  })

  it('fixture: three new, one change (engine, anchor, floor), others untouched', () => {
    const rows = planHabitsImport(plan(), [existing(), ...others])
    expect(rows.map((r) => r.kind)).toEqual(['create', 'create', 'create', 'update'])
    const upd = rows[3]
    if (upd?.kind !== 'update') throw new Error('expected an update')
    // The name differs only in case: it is present in the plan, so it changes.
    expect(upd.changes.map((c) => c.field)).toEqual(['name', 'engine', 'anchor', 'floor'])
    expect(upd.changes.find((c) => c.field === 'anchor')).toEqual({
      field: 'anchor',
      before: 'test anchor old',
      after: 'test anchor new',
    })
    expect(upd.changes.find((c) => c.field === 'engine')).toMatchObject({ before: '—', after: 'Emotions' })
  })

  it('a habit that already matches the plan is "same"', () => {
    const h = existing({ engine: 'emotions', anchor: 'test anchor new', floor: 'test floor new' })
    const rows = planHabitsImport(plan(withRow({ ...FIXTURE.habits[3], name: 'Habit test existing', emoji: '📓' })), [
      h,
    ])
    expect(rows[0]).toMatchObject({ kind: 'same' })
  })

  it('archived habits do not match (a new one is proposed); two live matches are invalid', () => {
    const archived = existing({ archivedAt: 5 })
    expect(planHabitsImport(plan(withRow({ name: 'Habit test existing', emoji: '✅' })), [archived])[0]?.kind).toBe(
      'create',
    )
    const twins = [existing(), existing({ id: 'h-twin' })]
    expect(planHabitsImport(plan(withRow({ name: 'Habit test existing' })), twins)[0]?.kind).toBe('invalid')
  })
})

describe('measure + measureLimits (M1)', () => {
  const limits = [
    { app: 'App A', minutes: 10 },
    { app: 'App B', minutes: 40 },
  ]

  it('accepts app limits on a new habit and makes it a habit to avoid', () => {
    const [row] = planHabitsImport(
      plan(
        withRow({ name: 'Habit test M', emoji: '📱', engine: 'mind', measure: 'app-limits', measureLimits: limits }),
      ),
      [],
    )
    expect(row).toMatchObject({
      kind: 'create',
      details: { measure: 'app-limits', measureLimits: limits, direction: 'avoid' },
    })
    if (row?.kind !== 'create') throw new Error('expected create')
    expect(row.fields).toContainEqual({ field: 'measureLimits', before: '—', after: 'App A 10, App B 40' })
  })

  it('rejects malformed limits, never clipping them', () => {
    expect(errorsOf(withRow({ name: 'Habit test X', emoji: '✅', measure: 'app-limits', measureLimits: [] }))).toEqual([
      expect.stringMatching(/measureLimits must be a non-empty array/),
    ])
    const errs = errorsOf(
      withRow({
        name: 'Habit test X',
        emoji: '✅',
        measure: 'app-limits',
        measureLimits: [
          { app: 'App A', minutes: 0 },
          { app: 'app b', minutes: 10 },
          { app: 'APP B', minutes: 10 },
          { app: 'App C', minutes: 10, extra: 1 },
        ],
      }),
    )
    expect(errs).toEqual([
      expect.stringMatching(/\[0\]\.minutes must be an integer 1–1440/),
      expect.stringMatching(/\[2\]\.app "APP B" is listed twice/),
      expect.stringMatching(/\[3\]\.extra is not a limit field/),
    ])
    expect(errorsOf(withRow({ name: 'Habit test X', emoji: '✅', measure: 'steps' }))).toEqual([
      expect.stringMatching(/measure must be one of app-limits/),
    ])
    expect(
      errorsOf(
        withRow({ name: 'Habit test X', emoji: '✅', measure: 'app-limits', direction: 'do', measureLimits: limits }),
      ),
    ).toEqual([expect.stringMatching(/direction must be avoid/)])
  })

  it('a measure with no limits, or limits with no measure, is an invalid row', () => {
    const [a] = planHabitsImport(plan(withRow({ name: 'Habit test M', emoji: '📱', measure: 'app-limits' })), [])
    expect(a).toMatchObject({ kind: 'invalid', errors: [expect.stringMatching(/needs measureLimits/)] })
    const [b] = planHabitsImport(plan(withRow({ name: 'Habit test M', emoji: '📱', measureLimits: limits })), [])
    expect(b).toMatchObject({ kind: 'invalid', errors: [expect.stringMatching(/needs measure "app-limits"/)] })
  })

  it('turning a "do" habit into a measured one switches it to avoid; null clears both fields', () => {
    const [on] = planHabitsImport(
      plan(withRow({ name: 'Habit test existing', measure: 'app-limits', measureLimits: limits })),
      [existing({ direction: 'do' })],
    )
    if (on?.kind !== 'update') throw new Error('expected update')
    expect(on.changes.map((c) => c.field)).toEqual(['direction', 'measure', 'measureLimits'])
    const [off] = planHabitsImport(plan(withRow({ name: 'Habit test existing', measure: null })), [
      existing({ direction: 'avoid', measure: 'app-limits', measureLimits: limits }),
    ])
    if (off?.kind !== 'update') throw new Error('expected update')
    expect(off.details.measure).toBeUndefined()
    expect(off.details.measureLimits).toBeUndefined()
  })

  it('edits show the limits list before → after; the same list is no change', () => {
    const h = existing({ direction: 'avoid', measure: 'app-limits', measureLimits: limits })
    const [same] = planHabitsImport(plan(withRow({ name: h.name, measureLimits: limits.map((l) => ({ ...l })) })), [h])
    expect(same?.kind).toBe('same')
    const next = [...limits, { app: 'App C', minutes: 15 }]
    const [upd] = planHabitsImport(plan(withRow({ name: h.name, measureLimits: next })), [h])
    if (upd?.kind !== 'update') throw new Error('expected update')
    expect(upd.changes).toEqual([
      { field: 'measureLimits', before: 'App A 10, App B 40', after: 'App A 10, App B 40, App C 15' },
    ])
    expect(upd.details).toMatchObject({ measure: 'app-limits', measureLimits: next, anchor: 'test anchor old' })
  })
})

describe('measure money + measureMoney (M3)', () => {
  const money = [
    { category: 'Category A', monthly: 25_000 },
    { category: 'Category B', monthly: null },
  ]

  it('accepts spending limits on a new habit and makes it a habit to avoid', () => {
    const [row] = planHabitsImport(
      plan(withRow({ name: 'Habit test S', emoji: '💶', engine: 'money', measure: 'money', measureMoney: money })),
      [],
    )
    expect(row).toMatchObject({
      kind: 'create',
      details: { measure: 'money', measureMoney: money, direction: 'avoid' },
    })
    if (row?.kind !== 'create') throw new Error('expected create')
    expect(row.fields).toContainEqual({
      field: 'measureMoney',
      before: '—',
      after: 'Category A €250, Category B budget',
    })
  })

  it('money needs categories; categories need measure money; switching kind drops the other list', () => {
    const [a] = planHabitsImport(plan(withRow({ name: 'Habit test S', emoji: '💶', measure: 'money' })), [])
    expect(a).toMatchObject({ kind: 'invalid', errors: [expect.stringMatching(/needs measureMoney/)] })
    const [b] = planHabitsImport(plan(withRow({ name: 'Habit test S', emoji: '💶', measureMoney: money })), [])
    expect(b).toMatchObject({ kind: 'invalid', errors: [expect.stringMatching(/needs measure "money"/)] })
    const [c] = planHabitsImport(
      plan(withRow({ name: 'Habit test existing', measure: 'money', measureMoney: money })),
      [existing({ direction: 'avoid', measure: 'app-limits', measureLimits: [{ app: 'App A', minutes: 10 }] })],
    )
    if (c?.kind !== 'update') throw new Error('expected update')
    expect(c.details.measureLimits).toBeUndefined()
    expect(c.details.measureMoney).toEqual(money)
  })

  it('rejects malformed categories, never clipping them', () => {
    const errs = errorsOf(
      withRow({
        name: 'Habit test X',
        emoji: '✅',
        measure: 'money',
        measureMoney: [
          { category: 'Category A', monthly: 1.5 },
          { category: 'category b', monthly: 100 },
          { category: 'CATEGORY B', monthly: 0 },
        ],
      }),
    )
    expect(errs).toEqual([
      expect.stringMatching(/\[0\]\.monthly must be integer cents/),
      expect.stringMatching(/\[2\]\.category "CATEGORY B" is listed twice/),
      expect.stringMatching(/\[2\]\.monthly must be integer cents/),
    ])
    expect(
      errorsOf(
        withRow({
          name: 'Habit test X',
          emoji: '✅',
          measure: 'money',
          measureMoney: [1, 2, 3, 4].map((i) => ({ category: `Category ${i}`, monthly: null })),
        }),
      ),
    ).toEqual([expect.stringMatching(/has 4 categories \(max 3\)/)])
  })
})

describe('habitsImportView', () => {
  it('counts the rows to write and the active habits the plan leaves alone', () => {
    const other: Habit = { ...existing(), id: 'h-other', name: 'Habit test other' }
    const archived: Habit = { ...existing(), id: 'h-arch', name: 'Habit test archived', archivedAt: 5 }
    const view = habitsImportView(
      {
        asOf: '2026-11-02',
        habits: [
          { name: 'Habit test new', emoji: '🧪', engine: 'mind' },
          { name: 'habit test existing', floor: 'test floor new' },
        ],
      },
      [existing(), other, archived],
    )
    expect(view.rows.map((r) => r.kind)).toEqual(['create', 'update'])
    expect(view.asOf).toBe('2026-11-02')
    expect(view.untouched).toBe(1)
    expect(habitsImportWrites(view)).toBe(2)
  })
})

describe('levels in the plan (HB1)', () => {
  const parse = (h: Record<string, unknown>) =>
    parseHabitsPlanJson(JSON.stringify({ habits: [{ name: 'Habit test levels', emoji: '📖', ...h }] }))

  it('reports bad values, long units, unknown keys and words given twice', () => {
    const bad = (h: Record<string, unknown>) => {
      const r = parse(h)
      return r.ok ? [] : r.errors
    }
    expect(bad({ minimo: { value: 0, unit: 'min' } })[0]).toMatch(/value must be a number above 0/)
    expect(bad({ minimo: { value: 1.234, unit: 'min' } })[0]).toMatch(/2 decimals/)
    expect(bad({ minimo: { value: 200000, unit: 'min' } })[0]).toMatch(/at most 100000/)
    expect(bad({ pieno: { value: 3, unit: 'x'.repeat(21) } })[0]).toMatch(/unit is too long/)
    expect(bad({ pieno: { value: 3, unit: 'km', extra: 1 } })[0]).toMatch(/extra is not a level field/)
    expect(bad({ pieno: 30 })[0]).toMatch(/must be an object/)
    expect(bad({ floor: 'a', minimo: { value: 3, unit: 'km', text: 'b' } })[0]).toMatch(/give the words once/)
  })

  it('takes minimo / pieno with value, unit and words; the words land in floor / normal', () => {
    const r = parse({
      minimo: { value: 10, unit: 'pagine', text: 'one page' },
      pieno: { value: 30.5, unit: 'pagine' },
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.plan.habits[0]).toMatchObject({
      minimo: { value: 10, unit: 'pagine' },
      floor: 'one page',
      pieno: { value: 30.5, unit: 'pagine' },
    })
    const [row] = planHabitsImport(r.plan, [])
    expect(row).toMatchObject({ kind: 'create' })
    if (row?.kind !== 'create') return
    expect(row.fields).toContainEqual({ field: 'minimo', before: '—', after: '10 pagine' })
  })

  it('an update changes the measure only; null clears it, the words stay', () => {
    const habit = existing({ floor: 'kept words', minimo: { value: 5, unit: 'min' } })
    const same = parse({ name: habit.name, emoji: habit.emoji, minimo: { value: 5, unit: 'min' } })
    if (!same.ok) throw new Error('invalid')
    expect(planHabitsImport(same.plan, [habit])[0]?.kind).toBe('same')
    const cleared = parse({ name: habit.name, emoji: habit.emoji, minimo: null })
    if (!cleared.ok) throw new Error('invalid')
    const [row] = planHabitsImport(cleared.plan, [habit])
    expect(row?.kind).toBe('update')
    if (row?.kind !== 'update') return
    expect(row.details.minimo).toBeUndefined()
    expect(row.details.floor).toBe('kept words')
    expect(row.changes).toEqual([{ field: 'minimo', before: '5 min', after: '—' }])
  })
})

describe('restored: describe(measure meal-diary', () => {
  describe('measure meal-diary + measureMealMin', () => {
    it('accepts a meal-diary habit to do with any weekly target', () => {
      const [row] = planHabitsImport(
        plan(withRow({ name: 'Habit test D', emoji: '🍽', measure: 'meal-diary', target: 4, measureMealMin: 2 })),
        [],
      )
      expect(row).toMatchObject({
        kind: 'create',
        details: { measure: 'meal-diary', measureMealMin: 2, target: 4, direction: 'do' },
      })
    })

    it('refuses it on a habit to avoid, a minimum out of 1-10, or a minimum without the measure', () => {
      const parseErrors = (extra: Record<string, unknown>) => {
        const r = parseHabitsPlanJson(JSON.stringify(withRow({ name: 'Habit test D', emoji: '🍽', ...extra })))
        return r.ok ? [] : r.errors
      }
      expect(parseErrors({ measure: 'meal-diary', direction: 'avoid' })[0]).toMatch(/direction must be do/)
      expect(parseErrors({ measure: 'meal-diary', measureMealMin: 11 })[0]).toMatch(/measureMealMin/)
      expect(parseErrors({ measure: 'meal-diary', measureMealMin: 0 })[0]).toMatch(/measureMealMin/)
      const bad = (extra: Record<string, unknown>) =>
        planHabitsImport(plan(withRow({ name: 'Habit test D', emoji: '🍽', ...extra })), [])[0]
      expect(bad({ measureMealMin: 2 })).toMatchObject({
        kind: 'invalid',
        errors: [expect.stringMatching(/measureMealMin needs measure "meal-diary"/)],
      })
    })
  })
})

describe('renamedFrom', () => {
  const rename = (over: Record<string, unknown> = {}) =>
    plan(withRow({ name: 'Habit test renamed', renamedFrom: 'Habit test existing', ...over }))

  it('renames the live habit of the old name, keeping its id, and merges the other fields', () => {
    const [row] = planHabitsImport(rename({ target: 5 }), [existing(), ...others])
    expect(row).toMatchObject({ kind: 'update', name: 'Habit test renamed', key: 'habit test renamed' })
    if (row?.kind !== 'update') throw new Error('expected an update')
    expect(row.habit.id).toBe('h-existing')
    expect(row.details).toMatchObject({ target: 5, why: 'test why kept' })
    expect(row.changes).toContainEqual({ field: 'name', before: 'Habit test existing', after: 'Habit test renamed' })
  })

  it('once renamed, the same row matches by the new name (no change = "same")', () => {
    const done = existing({ name: 'Habit test renamed', target: 5 })
    expect(planHabitsImport(rename({ target: 5 }), [done])[0]?.kind).toBe('same')
  })

  it('neither name live, or both live, is invalid: never a new habit', () => {
    expect(planHabitsImport(rename({ emoji: '🧹' }), others)[0]?.kind).toBe('invalid')
    const both = [existing(), existing({ id: 'h-new', name: 'Habit test renamed' })]
    expect(planHabitsImport(rename(), both)[0]?.kind).toBe('invalid')
  })

  it('validation: empty, same name, or clashing with another row', () => {
    expect(errorsOf(withRow({ name: 'Habit test a', renamedFrom: '' }))).toHaveLength(1)
    expect(errorsOf(withRow({ name: 'Habit test a', renamedFrom: 'habit TEST a' }))).toHaveLength(1)
    expect(
      errorsOf({
        habits: [
          { name: 'Habit test a', renamedFrom: 'Habit test b' },
          { name: 'Habit test b', emoji: '✅' },
        ],
      }),
    ).toHaveLength(1)
  })
})
