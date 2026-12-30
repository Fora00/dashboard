import { describe, expect, it } from 'vitest'
import type { LifeEntry, LifePlan, LifeScreenDay, LifeWeek } from '../../../lib/db'
import { addDays } from '../../../lib/dates'
import { buildScreenTime, weekScreen } from './screenTime'

const plan = (week: string): LifePlan => ({
  version: 1,
  week,
  focus: [],
  rules: [],
  tasks: [],
  trackers: [],
  checkins: [],
  sundayCheck: [],
})
const wk = (week: string): LifeWeek => ({ id: week, week, plan: plan(week), importedAt: 0, updatedAt: 0 })
const ans = (week: string, ref: string, answer: unknown): LifeEntry =>
  ({
    id: `${week}:sunday:${ref}`,
    week,
    ref,
    day: week,
    kind: 'sunday',
    value: { answer },
    createdAt: 0,
    updatedAt: 0,
  }) as LifeEntry

const measuredDays = (monday: string, n: number, minutes: number): LifeScreenDay[] =>
  Array.from({ length: n }, (_, i) => ({
    id: addDays(monday, i),
    updatedAt: 0,
    data: {
      partial: false,
      mac: 0,
      iphone: minutes * 60,
      ipad: 0,
      night: 0,
      claude: { active: 0, messages: 0, sessions: 0, night_messages: 0, projects: {} },
      categories: {},
      apps: { iphone: { Fotogram: minutes * 60 }, ipad: {}, mac: {}, web: {} },
    },
  }))
const byDay = (rows: LifeScreenDay[]) => new Map(rows.map((r) => [r.id, r.data]))

describe('weekScreen', () => {
  const typed = new Map([['screen-total', 500]])
  it('measured with enough days, or when nothing was typed; typed otherwise', () => {
    const five = byDay(measuredDays('2026-12-07', 5, 60))
    const two = byDay(measuredDays('2026-12-07', 2, 60))
    expect(weekScreen(typed, five, [])).toMatchObject({ source: 'measured', days: 5 })
    expect(weekScreen(typed, five, []).answers.get('screen-total')).toBe(300)
    expect(weekScreen(typed, two, [])).toMatchObject({ source: 'typed', days: 2, answers: typed })
    expect(weekScreen(new Map(), two, []).source).toBe('measured')
    expect(weekScreen(new Map(), new Map(), []).source).toBe('none')
  })
})

describe('buildScreenTime', () => {
  it('reads the measured days over an old typed copy, and says when the last week is in progress', () => {
    const weeks = [wk('2026-12-07'), wk('2026-12-14')]
    const entries = [ans('2026-12-07', 'screen-total', 100)]
    const rows = [...measuredDays('2026-12-07', 7, 60), ...measuredDays('2026-12-14', 1, 60)]
    const d = buildScreenTime(weeks, entries, '2026-12-14', 12, rows)
    expect(d.series.find((s) => s.id === 'screen-total')?.values).toEqual([420, 60])
    expect(d.series.some((s) => s.id === 'screen-games')).toBe(false)
    expect(d.inProgress).toBe(true)
    expect(buildScreenTime(weeks, entries, '2026-12-21', 12, rows).inProgress).toBe(false)
  })

  it('reads the fixed screen-time answers and picks the latest apps with deltas', () => {
    const weeks = [wk('2026-10-12'), wk('2026-10-05')]
    const entries = [
      ans('2026-10-05', 'screen-social', 90),
      ans('2026-10-12', 'screen-social', 120),
      ans('2026-10-05', 'screen-apps', JSON.stringify([{ app: 'Instagram', minutes: 60 }])),
      ans(
        '2026-10-12',
        'screen-apps',
        JSON.stringify([
          { app: 'Instagram', minutes: 80 },
          { app: 'Safari', minutes: 100 },
        ]),
      ),
    ]
    const d = buildScreenTime(weeks, entries, '2026-10-12', 12)
    expect(d.weeks).toEqual(['2026-10-05', '2026-10-12'])
    expect(d.series).toEqual([{ id: 'screen-social', label: 'Social', values: [90, 120] }])
    expect(d.apps?.week).toBe('2026-10-12')
    expect(d.apps?.rows[0]?.app).toBe('Safari')
    expect(d.apps?.previous.get('instagram')).toBe(60)
  })
})

describe('restored: describe(screen time in the export', () => {
  describe('screen time in the export', () => {
    it('prints a Screen time section and keeps the entries out of "removed"', async () => {
      const { buildExportMarkdown } = await import('../model')
      const entries = [
        ans('2026-10-12', 'screen-social', 135),
        ans('2026-10-12', 'screen-apps', JSON.stringify([{ app: 'Instagram', minutes: 80 }])),
      ]
      const md = buildExportMarkdown(plan('2026-10-12'), entries, '2026-10-12')
      expect(md).toContain('## Screen time')
      expect(md).toContain('- Social: 2h 15m')
      expect(md).toContain('- App più usate: Instagram 80m')
      expect(md).not.toContain('Removed from plan')
    })
  })
})
