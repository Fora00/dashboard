// HB-AUTO B2: the habit-history import (rebuilt changes, invented fixtures).
import { describe, expect, it } from 'vitest'
import type { Habit } from '../../lib/db'
import { historyWrites, parseHabitHistoryJson, planHistoryImport } from './habitHistoryImport'
import { attachHistory, habitOn } from './habitVersions'
import { decodeHabitHistoryParam } from './habitHistoryImport'
import { encodeHabitHistoryParam } from './habitHistoryImport'

const TODAY = '2026-12-14'
const habitA: Habit = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Habit A',
  emoji: '🅰️',
  createdAt: 1,
  direction: 'avoid',
  grace: 4,
}
const habitB: Habit = { id: '22222222-2222-4222-8222-222222222222', name: 'Habit B', emoji: '🅱️', createdAt: 1 }

const file = {
  rows: [
    {
      habitName: 'Habit A',
      validFrom: '2026-11-16',
      changes: ['Tolleranza: 2 → 4 scivoloni a settimana'],
      rulesPatch: { grace: 4 },
      beforePatch: { grace: 2 },
      note: 'troppo stretta',
    },
    { habitName: 'Habit A', validFrom: '2026-10-05', rulesPatch: { grace: 2 }, beforePatch: { grace: 1 } },
  ],
}

describe('parseHabitHistoryJson', () => {
  it('accepts { rows } or a bare array, defaults the kind to edit', () => {
    const r = parseHabitHistoryJson(JSON.stringify(file), TODAY)
    expect(r.ok && r.rows.map((x) => x.kind)).toEqual(['edit', 'edit'])
    expect(parseHabitHistoryJson(JSON.stringify(file.rows), TODAY).ok).toBe(true)
  })

  it('refuses bad rows with one error each', () => {
    const r = parseHabitHistoryJson(
      JSON.stringify([
        { validFrom: '2026-11-01' },
        { habitName: 'Habit A', validFrom: '01/11/2026' },
        { habitName: 'Habit A', validFrom: '2027-01-01' },
        { habitName: 'Habit A', validFrom: '2026-11-01', kind: 'rename' },
        { habitName: 'Habit A', validFrom: '2026-11-01', rulesPatch: { archivedAt: 1 } },
      ]),
      TODAY,
    )
    expect(r.ok).toBe(false)
    expect(!r.ok && r.errors).toEqual([
      'Row 1: habitName or habitId is required',
      'Row 2: validFrom must be YYYY-MM-DD',
      'Row 3: validFrom 2027-01-01 is in the future',
      'Row 4: unknown kind "rename"',
      'Row 5 rulesPatch: archivedAt is not a habit rule',
    ])
    expect(parseHabitHistoryJson('nope', TODAY)).toEqual({ ok: false, errors: ['Not valid JSON'] })
  })

  it('round-trips through the link param', () => {
    const d = encodeHabitHistoryParam(JSON.stringify(file))
    const r = decodeHabitHistoryParam(d, TODAY)
    expect(r.ok && r.rows).toHaveLength(2)
  })
})

describe('planHistoryImport', () => {
  const parsed = parseHabitHistoryJson(JSON.stringify(file), TODAY)
  const rows = parsed.ok ? parsed.rows : []

  it('matches by exact name, rebuilds the chain oldest first, and marks the rows ricostruito', () => {
    const plan = planHistoryImport(rows, [habitA, habitB], [], 0)
    expect(plan.rows.map((r) => r.status)).toEqual(['new', 'new'])
    const [nov, oct] = plan.rows as Extract<(typeof plan.rows)[number], { version: unknown }>[]
    expect(oct!.version).toMatchObject({ source: 'ricostruito', before: { grace: 1 }, rules: { grace: 2 } })
    expect(oct!.version.changes).toEqual(['Tolleranza: 1 → 2 scivoloni a settimana'])
    expect(nov!.version).toMatchObject({ before: { grace: 2 }, rules: { grace: 4 }, note: 'troppo stretta' })
    // The past is judged by the rebuilt rules.
    const [h] = attachHistory([habitA], historyWrites(plan))
    expect(habitOn(h!, '2026-09-01').grace).toBe(1)
    expect(habitOn(h!, '2026-10-20').grace).toBe(2)
    expect(habitOn(h!, '2026-12-01').grace).toBe(4)
  })

  it('importing the same file again writes nothing', () => {
    const first = historyWrites(planHistoryImport(rows, [habitA], [], 5))
    const again = planHistoryImport(rows, [habitA], first, 9)
    expect(again.rows.map((r) => r.status)).toEqual(['same', 'same'])
    expect(historyWrites(again)).toEqual([])
  })

  it('refuses a row whose habit is missing or ambiguous', () => {
    const twin: Habit = { ...habitB, id: '33333333-3333-4333-8333-333333333333', name: 'Habit A' }
    expect(planHistoryImport(rows.slice(0, 1), [habitB], [], 0).rows[0]).toMatchObject({
      status: 'invalid',
      errors: ['No habit with this name'],
    })
    expect(planHistoryImport(rows.slice(0, 1), [habitA, twin], [], 0).rows[0]).toMatchObject({
      status: 'invalid',
      errors: ['2 habits have this name'],
    })
  })
})
