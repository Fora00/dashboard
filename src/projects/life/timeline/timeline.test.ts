import { describe, expect, it } from 'vitest'
import type { LifeEngineKey, LifeEngineWeek, LifeEntry, LifePlan, LifeWeek, LifeWeekEngines } from '../../../lib/db'
import { buildTimeline } from './timeline'

const row = (week: string, extra: Partial<LifePlan> = {}): LifeWeek =>
  ({
    id: week,
    week,
    plan: {
      version: 1,
      week,
      focus: [],
      rules: [],
      tasks: [],
      trackers: [],
      sundayCheck: [],
      checkins: [],
      ...extra,
    },
    importedAt: 0,
    updatedAt: 0,
  }) as LifeWeek

const focusEntry = (week: string, ref: string, value: { done: boolean; cancelled?: boolean }): LifeEntry =>
  ({ id: `${week}:focus:${ref}`, week, kind: 'focus', ref, day: week, value, createdAt: 1, updatedAt: 1 }) as LifeEntry

// The plan's shares are the weeks before: only its lens may show (RV10).
const ENGINES = { attention: { career: 100 }, lens: 'physical-health', lensNote: '' }
const historyRow = (week: string, share: LifeEngineWeek['work']['share']): LifeEngineWeek => ({
  id: week,
  week,
  work: { lines: 10, share },
  talk: { messages: 0, share: {} },
  habitsDone: {},
  health: { climbs: 0, climbsUnticked: 0, climbMin: 0, climbVote: null, runs: 0, runKm: 0, mealDays: null },
  updatedAt: 0,
})

const noLeads = new Map<string, LifeEngineKey>()

describe('buildTimeline', () => {
  it('groups weeks by the month of their Monday, newest month and week first', () => {
    const months = buildTimeline({
      weeks: [row('2026-10-26'), row('2026-11-02'), row('2026-11-09')],
      entries: [],
      leads: noLeads,
      currentWeek: '2026-11-09',
    })
    expect(months.map((m) => m.month)).toEqual(['2026-11', '2026-10'])
    expect(months[0]!.weeks.map((w) => w.week)).toEqual(['2026-11-09', '2026-11-02'])
    expect(months[1]!.weeks.map((w) => w.week)).toEqual(['2026-10-26'])
  })

  it('a week row has engines segments, lens and focus done/planned without cancelled ones', () => {
    const w = row('2026-11-30', {
      engines: ENGINES as LifeWeekEngines,
      focus: [
        { id: 'a', title: 'A' },
        { id: 'b', title: 'B' },
        { id: 'c', title: 'C' },
      ] as LifePlan['focus'],
    })
    const entries = [
      focusEntry('2026-11-30', 'a', { done: true }),
      focusEntry('2026-11-30', 'c', { done: false, cancelled: true }),
      // Another week's entry never counts here.
      focusEntry('2026-11-23', 'b', { done: true }),
    ]
    const [month] = buildTimeline({
      weeks: [w],
      entries,
      leads: noLeads,
      currentWeek: '2026-11-30',
      history: [historyRow('2026-11-30', { relationships: 60, mind: 20, system: 10 })],
    })
    const week = month!.weeks[0]!
    expect(week.hasEngines).toBe(true)
    expect(week.segments.map((s) => s.key)).toEqual(['mind', 'relationships', 'system'])
    expect(week.lens).toBe('physical-health')
    expect(week.focus).toEqual({ done: 1, total: 2 })
  })
})

describe('monthAttention', () => {
  it('averages the shares over the measured weeks, a missing engine counting 0', () => {
    const [month] = buildTimeline({
      // A plan without its own row does not count, whatever shares it carries.
      weeks: [row('2026-11-30', { engines: ENGINES as LifeWeekEngines })],
      entries: [],
      leads: noLeads,
      currentWeek: '2026-11-30',
      history: [historyRow('2026-11-23', { mind: 60, system: 40 }), historyRow('2026-11-09', { mind: 20 })],
    })
    expect(month!.attention!.weeks).toBe(2)
    expect(month!.attention!.segments.map((s) => [s.key, s.share, s.width])).toEqual([
      ['mind', 40, 40],
      ['system', 20, 20],
    ])
  })
})
