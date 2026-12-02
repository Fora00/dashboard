import { describe, expect, it } from 'vitest'
import type { LifeEngineKey, LifeEntry, LifePlan, LifeWeek, LifeWeekEngines } from '../../../lib/db'
import { buildTimeline, dayLabelIt, monthLabelIt, weekRangeIt } from './timeline'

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

const ENGINES = { attention: { relationships: 60, mind: 20, system: 10 }, lens: 'physical-health', lensNote: '' }
const noLeads = new Map<string, LifeEngineKey>()

describe('buildTimeline', () => {
  it('is empty with no weeks and no leads', () => {
    expect(buildTimeline({ weeks: [], entries: [], leads: noLeads, currentWeek: '2026-11-30' })).toEqual([])
  })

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

  it('fills gaps and runs up to the current week with empty weeks', () => {
    const months = buildTimeline({
      weeks: [row('2026-11-02'), row('2026-11-16')],
      entries: [],
      leads: noLeads,
      currentWeek: '2026-11-30',
    })
    const weeks = months[0]!.weeks
    expect(weeks.map((w) => w.week)).toEqual(['2026-11-30', '2026-11-23', '2026-11-16', '2026-11-09', '2026-11-02'])
    const empty = weeks.find((w) => w.week === '2026-11-09')!
    expect(empty).toEqual({ week: '2026-11-09', row: null, segments: [], hasEngines: false, focus: null, lens: null })
    expect(weeks[0]!.row).toBeNull()
  })

  it('keeps a stored week later than the current one', () => {
    const months = buildTimeline({
      weeks: [row('2026-11-23'), row('2026-12-07')],
      entries: [],
      leads: noLeads,
      currentWeek: '2026-11-30',
    })
    expect(months.map((m) => m.month)).toEqual(['2026-12', '2026-11'])
    expect(months[0]!.weeks.map((w) => w.week)).toEqual(['2026-12-07'])
    expect(months[1]!.weeks.map((w) => w.week)).toEqual(['2026-11-30', '2026-11-23'])
  })

  it('carries each month lead, and shows a month that only has a lead', () => {
    const leads = new Map<string, LifeEngineKey>([
      ['2026-11', 'relationships'],
      ['2026-12', 'mind'],
    ])
    const months = buildTimeline({ weeks: [row('2026-11-30')], entries: [], leads, currentWeek: '2026-11-30' })
    expect(months.map((m) => [m.month, m.lead, m.weeks.length])).toEqual([
      ['2026-12', 'mind', 0],
      ['2026-11', 'relationships', 1],
    ])
  })

  it('lead is null for a month without one', () => {
    const months = buildTimeline({ weeks: [row('2026-11-30')], entries: [], leads: noLeads, currentWeek: '2026-11-30' })
    expect(months[0]!.lead).toBeNull()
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
    const [month] = buildTimeline({ weeks: [w], entries, leads: noLeads, currentWeek: '2026-11-30' })
    const week = month!.weeks[0]!
    expect(week.hasEngines).toBe(true)
    expect(week.segments.map((s) => s.key)).toEqual(['mind', 'relationships', 'system'])
    expect(week.lens).toBe('physical-health')
    expect(week.focus).toEqual({ done: 1, total: 2 })
  })

  it('a plan without engines or focus has no bar and no focus count', () => {
    const [month] = buildTimeline({
      weeks: [row('2026-11-30')],
      entries: [],
      leads: noLeads,
      currentWeek: '2026-11-30',
    })
    const week = month!.weeks[0]!
    expect(week.row).not.toBeNull()
    expect(week.hasEngines).toBe(false)
    expect(week.segments).toEqual([])
    expect(week.focus).toBeNull()
    expect(week.lens).toBeNull()
  })
})

describe('Italian labels', () => {
  it('formats months, days and week ranges', () => {
    expect(monthLabelIt('2026-11')).toBe('Novembre 2026')
    expect(dayLabelIt('2026-11-30')).toBe('30 nov')
    expect(weekRangeIt('2026-11-30')).toBe('30 nov – 6 dic')
  })
})
