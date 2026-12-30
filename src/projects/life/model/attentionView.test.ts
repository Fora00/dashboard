import { describe, expect, it } from 'vitest'
import type { LifeEngineWeek, LifePlan, LifeWeek } from '../../../lib/db'
import { attentionBars, attentionLine, attentionSegments, engineExportLines, weekAttention } from './index'
import { buildExportMarkdown } from './index'

const plan = (engines?: unknown, week = '2026-12-07'): LifePlan =>
  ({
    version: 1,
    week,
    focus: [],
    rules: [],
    checkins: [],
    tasks: [],
    sundayCheck: [],
    trackers: [],
    ...(engines ? { engines } : {}),
  }) as unknown as LifePlan
const row = (week: string, engines?: unknown): LifeWeek =>
  ({ id: week, week, plan: plan(engines, week), updatedAt: 0 }) as unknown as LifeWeek

/** The plan's engines: its shares are the weeks before, so they must never show (RV10). */
const E = { attention: { career: 90, me: 10 }, lens: 'physical-health', lensNote: 'Climbing twice' }

const measured = (week: string, share: LifeEngineWeek['work']['share']): LifeEngineWeek => ({
  id: week,
  week,
  work: { lines: 10, share },
  talk: { messages: 0, share: {} },
  habitsDone: {},
  health: { climbs: 0, climbsUnticked: 0, climbMin: 0, climbVote: null, runs: 0, runKm: 0, mealDays: null },
  updatedAt: 0,
})
const H = measured('2026-12-07', { relationships: 55, environment: 8, mind: 30, system: 6 })

describe('weekAttention: shares from the week’s own history row, lens from its plan', () => {
  const W = '2026-12-07'
  it.each([
    ['plan and row', row(W, E), H, H.work.share, 'physical-health'],
    ['row only', null, H, H.work.share, null],
    ['plan only: no shares, not the plan’s', row(W, E), null, null, 'physical-health'],
    ['a row with no work lines: not measured, not zero', row(W, E), measured(W, {}), null, 'physical-health'],
    ['another week’s row', row(W, E), measured('2026-11-30', { mind: 100 }), null, 'physical-health'],
    ['neither', row(W), null, null, null],
  ])('%s', (_name, week, history, shares, lens) => {
    expect(weekAttention(week, history)).toMatchObject({ shares, lens })
  })
})

describe('attention line', () => {
  it('top 2, lead in parentheses when not in the top 2, then the lens', () => {
    expect(attentionLine(row('2026-12-07', E), 'environment', H)).toBe(
      'Attenzione: Rel 55% · Mind 30% · Env 8% (lead Env) · Lente: Health',
    )
  })
  it('no lead extra when the lead is in the top 2; no lens when null', () => {
    expect(attentionLine(row('2026-12-07', { ...E, lens: null }), 'mind', H)).toBe('Attenzione: Rel 55% · Mind 30%')
  })

  it('only the lens when the week was not measured, null with neither', () => {
    expect(attentionLine(row('2026-12-07', E), 'mind')).toBe('Lente: Health')
    expect(attentionLine(row('2026-12-07'), 'mind')).toBeNull()
  })
})

describe('attention bars', () => {
  it('keeps the last 8 weeks oldest first, empty bars without engines', () => {
    const weeks = Array.from({ length: 10 }, (_, i) => row(`2026-10-${String(i + 1).padStart(2, '0')}`, E))
    const bars = attentionBars(weeks, 8, [measured('2026-10-10', { mind: 100 })])
    expect(bars).toHaveLength(8)
    expect(bars[0]!.week).toBe('2026-10-03')
    expect(bars[7]!.hasEngines).toBe(true)
    expect(bars[0]).toMatchObject({ hasEngines: false, segments: [] })
  })

  it('segments in key order, widths sum to 100 at most', () => {
    const segs = attentionSegments(row('2026-12-07', E), H)
    expect(segs.map((s) => s.key)).toEqual(['mind', 'relationships', 'environment', 'system'])
    expect(segs.reduce((a, s) => a + s.width, 0)).toBeCloseTo(99)
  })
})

describe('week export engines', () => {
  it('lists the measured shares > 0 and the lens', () => {
    expect(engineExportLines(plan(E), H)).toEqual([
      '## Engines',
      '',
      '- Mind 30%',
      '- Rel 55%',
      '- Env 8%',
      '- Sys 6%',
      '- Lens: physical-health — Climbing twice',
      '',
    ])
  })

  it('nothing when absent; the whole export, JSON included, never carries the plan’s shares', () => {
    expect(engineExportLines(plan())).toEqual([])
    expect(buildExportMarkdown(plan(), [])).not.toContain('## Engines')
    const md = buildExportMarkdown(plan(E), [], undefined, [], undefined, null, [], H)
    expect(md).toContain('## Engines\n\n- Mind 30%')
    expect(md).toContain('"relationships": 55')
    const unmeasured = buildExportMarkdown(plan(E), [])
    expect(unmeasured).toContain('- Shares: not measured\n- Lens: physical-health')
    for (const text of [md, unmeasured]) expect(text).not.toMatch(/career|Career/)
  })
})
