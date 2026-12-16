import { describe, expect, it } from 'vitest'
import type { LifePlan, LifeWeek } from '../../../lib/db'
import { attentionBars, attentionLine, engineExportLines } from './index'
import { attentionSegments } from './index'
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

const E = {
  attention: { relationships: 55, environment: 8, mind: 30, system: 6 },
  lens: 'physical-health',
  lensNote: 'Climbing twice',
}

describe('attention line', () => {
  it('top 2, lead in parentheses when not in the top 2, then the lens', () => {
    expect(attentionLine(row('2026-12-07', E), 'environment')).toBe(
      'Attenzione: Rel 55% · Mind 30% · Env 8% (lead Env) · Lente: Health',
    )
  })
  it('no lead extra when the lead is in the top 2; no lens when null', () => {
    expect(attentionLine(row('2026-12-07', { ...E, lens: null }), 'mind')).toBe('Attenzione: Rel 55% · Mind 30%')
  })

  it('null without engines', () => {
    expect(attentionLine(row('2026-12-07'), 'mind')).toBeNull()
  })
})

describe('attention bars', () => {
  it('keeps the last 8 weeks oldest first, empty bars without engines', () => {
    const weeks = Array.from({ length: 10 }, (_, i) =>
      row(`2026-10-${String(i + 1).padStart(2, '0')}`, i === 9 ? E : undefined),
    )
    const bars = attentionBars(weeks)
    expect(bars).toHaveLength(8)
    expect(bars[0]!.week).toBe('2026-10-03')
    expect(bars[7]!.hasEngines).toBe(true)
    expect(bars[0]).toMatchObject({ hasEngines: false, segments: [] })
  })

  it('segments in key order, widths sum to 100 at most', () => {
    const segs = attentionSegments(row('2026-12-07', E))
    expect(segs.map((s) => s.key)).toEqual(['mind', 'relationships', 'environment', 'system'])
    expect(segs.reduce((a, s) => a + s.width, 0)).toBeCloseTo(99)
  })
})

describe('week export engines', () => {
  it('lists shares > 0 and the lens', () => {
    expect(engineExportLines(plan(E))).toEqual([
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

  it('nothing when absent, and buildExportMarkdown echoes it', () => {
    expect(engineExportLines(plan())).toEqual([])
    expect(buildExportMarkdown(plan(), [])).not.toContain('## Engines')
    expect(buildExportMarkdown(plan(E), [])).toContain('## Engines\n\n- Mind 30%')
  })
})
