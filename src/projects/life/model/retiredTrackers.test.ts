import { describe, expect, it } from 'vitest'
import type { LifeEntry, LifePlan } from '../../../lib/db'
import { buildExportMarkdown, pastTrackers, summarizeWeek } from './index'

// Trackers are retired (2026-12-01): an older week's stored plan may still
// carry them, with +1s, Spock whys and ideas. They stay stored, readable by
// the model, but no screen and no export shows them.

const WEEK = '2026-10-19'
const plan: LifePlan = {
  version: 1,
  week: WEEK,
  focus: [],
  rules: [],
  tasks: [],
  trackers: [{ id: 'tr1', emoji: '⭐', label: 'Tracker A', target: 3, max: null, energy: false }],
  sundayCheck: [{ id: 'q1', label: 'Question A', type: 'number', tracker: 'tr1' }],
  checkins: [],
}
const e = (kind: 'why' | 'idea' | 'tracker', ref: string, value: object, week = WEEK): LifeEntry =>
  ({
    id: `${kind}${ref}${week}${Math.random()}`,
    week,
    kind,
    ref,
    day: week,
    value,
    createdAt: 1,
    updatedAt: 1,
  }) as LifeEntry

const entries = [
  e('tracker', 'tr1', {}),
  e('tracker', 'tr1', {}),
  e('why', 'tr1', { reason: 'Reason A' }),
  e('idea', 'tr1', { text: 'Idea A', status: 'open' }),
  e('why', 'gone', { reason: 'Reason B' }),
]

describe('retired trackers in the week summary and export', () => {
  it('never lists tracker +1s, whys or ideas as removed', () => {
    expect(summarizeWeek(plan, entries).removed).toEqual([])
  })

  it('keeps the linked answer of an older week, without naming the tracker', () => {
    const md = buildExportMarkdown(plan, entries)
    expect(md).toContain('- Question A: 2')
    expect(md).not.toContain('## Trackers')
    expect(md).not.toContain('Tracker A')
    expect(md).not.toContain('Reason A')
    expect(md).not.toContain('Idea A')
    expect(md).not.toContain('(from tracker)')
    expect(md).not.toMatch(/"kind": "(tracker|why|idea)"/)
  })
})

describe('pastTrackers (read-only archive of a past week)', () => {
  it('totals each tracker of that week only, with its why', () => {
    const other = { ...e('tracker', 'tr1', {}, '2026-10-12') }
    expect(pastTrackers(plan, [...entries, other])).toEqual([
      { id: 'tr1', emoji: '⭐', label: 'Tracker A', total: 2, target: 3, why: 'Reason A' },
    ])
  })
})
