// KS1: one contract test for every table of every sync engine, so the
// per-engine tests don't each re-check their mappers. For each table it builds
// a server row from the column types in database.types.ts (plus a few
// per-table values below, where the mapper validates a format), then checks:
// - `columns` names only real columns of the remote table;
// - fromRow accepts the row and keeps its id;
// - toRow writes only listed columns, and fromRow(toRow(local)) === local.
// The engine's own behaviour (outbox, pull, realtime, errors) is tested once,
// in cloudSync.test.ts.
import '../test/fakeDb'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AnyTableSync } from './cloudSync'
import { sanitizeFeatures } from '../projects/events/interest'
import { engines } from './engines'

/** Column name -> TS type, per public table, read from the generated types. */
function remoteColumns(): Map<string, Map<string, string>> {
  const src = readFileSync(join(process.cwd(), 'src/lib/database.types.ts'), 'utf8')
  const pub = src.slice(src.indexOf('  public: {'))
  const tables = pub.slice(0, pub.indexOf('\n    Views: {'))
  const out = new Map<string, Map<string, string>>()
  for (const m of tables.matchAll(/\n {6}([a-z_]+): \{\n {8}Row: \{\n([\s\S]*?)\n {8}\}/g)) {
    const cols = new Map<string, string>()
    for (const c of m[2]!.matchAll(/^ {10}([a-z_]+): (.+)$/gm)) cols.set(c[1]!, c[2]!)
    out.set(m[1]!, cols)
  }
  return out
}

/** A plausible value for a column of this type (nullable: the value, not
 *  null). Variant 1 differs from variant 0 wherever the type allows, so a
 *  mapper that drops or hard-codes a field shows up. */
function sample(col: string, type: string, v: 0 | 1): unknown {
  const t = type.replace(/ \| null$/, '')
  if (t === 'number') return col.endsWith('_at') ? 1_700_000_000_000 + v : 1 + v
  if (t === 'boolean') return v === 0
  if (t === 'number[]') return [1 + v]
  if (t === 'boolean[]') return [v === 0]
  if (t === 'string[]') return [v ? 'b' : 'a']
  if (t.includes('Json')) return {}
  if (col === 'id' || col.endsWith('_id')) return `00000000-0000-4000-8000-00000000000${v}`
  if (/(^|_)(date|day)$/.test(col) || col === 'week' || col.endsWith('_week')) return `2026-12-1${4 + v}`
  if (col === 'month') return `2026-1${1 + v}`
  if (col.endsWith('_at')) return `2026-12-1${4 + v}T10:00:00.000Z`
  return v ? 'b' : 'a'
}

/** Values a mapper validates more strictly than its column type. */
const OVERRIDES: Record<string, Record<string, unknown>> = {
  life_engines: { id: '2026-12:emotions', month: '2026-12', engine: 'emotions', score: 3 },
  habit_checks: { status: 'over' },
  habit_versions: { kind: 'note', source: 'import' },
  // measure and levels: round-tripped with real values in habitSync.test.ts
  habits: {
    social: 'person',
    direction: 'do',
    grace_scope: 'week',
    engine: 'emotions',
    measure: null,
    measure_limits: null,
    measure_money: null,
    measure_meal_min: null,
    measure_sport: null,
    minimo: null,
    pieno: null,
  },
  event_interest: { value: 1, features: sanitizeFeatures({}) },
  tarot_readings: { spread: 'three' },
  learning_position: { tab: 'quiz' },
  learning_reviews: { kind: 'card', due: '2026-12-14', reviewed_on: '2026-12-13' },
  money_totals: { month: '2026-12', kind: 'spend', uber: 'want' },
  money_budgets: { from_month: '2026-01', to_month: '2026-12' },
  money_budget_choices: { month: '2026-12', pick: 'dashboard' },
  money_goals: { id: '2026', rate_bp: 1500 },
  money_balances: { month: '2026-12', grp: 'risparmi' },
  money_recurring_choices: { id: 'affitto', choice: 'confirmed' },
  money_unusual_dismissals: { id: 'cat:2026-12:casa' },
  sites: { status: 'live', pages_status: 'built' },
  site_notes: { kind: 'idea' },
  custom_events: { image: null, repeat_every: 'weekly' },
  event_prefs: { id: 'prefs', favourite_categories: ['concerts'] },
  event_interest_profile: { id: 'wd:6', seed: 0.5, pin: 'up' },
  project_prefs: { layout: ['a'] },
  esercizi_plan: {
    id: 'plan',
    goal: 'forza',
    days: 3,
    minutes: 30,
    workouts: [{ key: 'A', items: [{ id: 'squat', name: 'Squat', sets: 3, warmup: false }] }],
    adjust: { squat: { amount: 12, load: '', at: 1_700_000_000_000 } },
  },
  esercizi_sessions: {
    workout: 'B',
    started_at: 1_700_000_000_000,
    ended_at: 1_700_000_900_000,
    entries: [
      {
        id: 'goblet-squat',
        name: 'Goblet squat',
        unit: 'reps',
        per: '',
        warmup: false,
        sets: [{ amount: 8, load: 'kg:12' }],
        effort: 'ok',
      },
    ],
  },
}

/** Tables whose rows carry a validated JSON document: the mapper is tested
 *  with a real document next to the domain model, not with a generated row. */
const DOCUMENT_TABLES = new Set(['life_engine_weeks', 'life_screen_days', 'life_auto_days', 'event_marks'])

const remotes = remoteColumns()
const tables: AnyTableSync[] = engines.flatMap((e) => e.sync.tables)

describe('every synced table: columns and mappers', () => {
  it('lists each remote table once', () => {
    const names = tables.map((t) => t.remote as string)
    expect(new Set(names).size).toBe(names.length)
  })

  it.each(tables.map((t) => [t.remote as string, t] as const))('%s', (remote, t) => {
    const cols = remotes.get(remote)
    expect(cols, `${remote} in database.types.ts`).toBeDefined()
    const listed = t.columns.split(',').map((c) => c.trim())
    for (const c of listed) expect(cols!.has(c), `${remote}.${c} exists`).toBe(true)

    if (DOCUMENT_TABLES.has(remote)) return

    for (const v of [0, 1] as const) {
      const row: Record<string, unknown> = {}
      for (const c of listed) row[c] = sample(c, cols!.get(c)!, v)
      Object.assign(row, OVERRIDES[remote])

      const local = t.fromRow(row) as { id: string } | null
      expect(local, `${remote}: fromRow accepts a well-formed row`).toBeTruthy()
      expect(local!.id).toBe(row.id)

      const back = t.toRow(local!) as Record<string, unknown>
      for (const k of Object.keys(back)) expect(listed, `${remote}.${k} is in columns`).toContain(k)
      for (const k of Object.keys(back)) expect(back[k], `${remote}.${k} survives row -> local -> row`).toEqual(row[k])
      expect(t.fromRow(back)).toEqual(local)
    }
  })
})
