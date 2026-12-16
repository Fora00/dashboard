import { describe, expect, it } from 'vitest'
import type { LifeEngineWeek, LifePlan, LifeWeek } from '../../../lib/db'
import {
  historyEngines,
  isoWeekMonday,
  mondayIsoWeek,
  engineHistoryWire,
  planEngineHistoryImport,
  validateEngineHistory,
  weekAttention,
  type EngineHistory,
} from './index'
import { attentionBars } from './index'
import { attentionLine } from './index'
import { healthWeeks } from './index'
import { normalizeEngineWeek } from './index'
import { parseEngineHistoryJson } from './index'
import { talkWeeks } from './index'

// EA1b: engine history validator, upsert-by-week plan, and the precedence of
// the plan's `engines` over the history's `work`. Synthetic numbers only.

const health = { climbs: 2, climbsUnticked: 0, climbMin: 120, climbVote: 6.5, runs: 1, runKm: 5.2, mealDays: 4 }
const rawWeek = (week: string, share: Record<string, number> = { mind: 60, me: 40 }) => ({
  week,
  work: { lines: 10, share },
  talk: { messages: 0, share: {} },
  habitsDone: { emotions: 3 },
  health,
})

function history(...weeks: unknown[]): EngineHistory {
  const r = validateEngineHistory({ generated: '2026-12-01', note: 'free text, dropped', weeks })
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r.history
}

describe('ISO weeks', () => {
  it('maps a week to its Monday and back', () => {
    expect(isoWeekMonday('2026-W48')).toBe('2026-11-23')
    expect(isoWeekMonday('2026-W01')).toBe('2025-12-29')
    expect(isoWeekMonday('2020-W53')).toBe('2020-12-28')
    expect(mondayIsoWeek('2026-11-23')).toBe('2026-W48')
    expect(mondayIsoWeek('2025-12-29')).toBe('2026-W01')
  })

  it('refuses weeks that do not exist', () => {
    expect(isoWeekMonday('2025-W53')).toBeNull()
    expect(isoWeekMonday('2026-W53')).toBe('2026-12-28')
    expect(isoWeekMonday('2026-W00')).toBeNull()
    expect(isoWeekMonday('2026-48')).toBeNull()
    expect(isoWeekMonday(48)).toBeNull()
  })
})

describe('validateEngineHistory', () => {
  it('accepts the file shape: weeks sorted, Monday keys, canonical shares, note dropped', () => {
    const h = history(rawWeek('2026-W48', { me: 40, mind: 60, career: 0 }), rawWeek('2026-W27'))
    expect(h.generated).toBe('2026-12-01')
    expect(h.weeks.map((w) => w.week)).toEqual(['2026-06-29', '2026-11-23'])
    expect(Object.keys(h.weeks[1]!.work.share)).toEqual(['mind', 'me'])
    expect(h.weeks[1]).toMatchObject({ habitsDone: { emotions: 3 }, health })
    expect(engineHistoryWire(h)).not.toContain('free text')
  })

  it('accepts an empty share, a null vote and null meal days', () => {
    const h = history({ ...rawWeek('2026-W27', {}), health: { ...health, climbVote: null, mealDays: null } })
    expect(h.weeks[0]!.work.share).toEqual({})
    expect(h.weeks[0]!.health).toMatchObject({ climbVote: null, mealDays: null })
  })

  it('caps the number of weeks and refuses non-JSON', () => {
    const many = Array.from({ length: 261 }, () => rawWeek('2026-W01'))
    expect(validateEngineHistory({ weeks: many })).toEqual({ ok: false, errors: ['Too many weeks: 261 (max 260)'] })
    expect(parseEngineHistoryJson('{').ok).toBe(false)
  })

  it('round-trips through the link wire', () => {
    const h = history(rawWeek('2026-W48'), rawWeek('2026-W49'))
    const back = parseEngineHistoryJson(engineHistoryWire(h))
    expect(back).toEqual({ ok: true, history: h })
  })

  it('reports every error with its path', () => {
    const r = validateEngineHistory({
      weeks: [
        rawWeek('2026-W60'),
        { ...rawWeek('2026-W40', { mind: 101 }), habitsDone: { nope: 1 } },
        { ...rawWeek('2026-W41', { mind: 70, me: 40 }), health: { ...health, runKm: -1, mealDays: 8 } },
        rawWeek('2026-W42'),
        rawWeek('2026-W42'),
      ],
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.errors).toEqual([
      'weeks[0].week must be an ISO week like 2026-W48',
      'weeks[1].work.share.mind must be a whole number from 0 to 100',
      'weeks[1].habitsDone: unknown engine "nope"',
      'weeks[2].work.share: the shares add up to 110, over 100',
      'weeks[2].health.runKm must be a number from 0 to 1000',
      'weeks[2].health.mealDays must be null or a whole number from 0 to 7',
      'weeks[4]: 2026-W42 appears twice',
    ])
  })
})

describe('planEngineHistoryImport (upsert by week)', () => {
  const now = 1000
  it('adds new weeks, rewrites changed ones, keeps the rest; re-import writes nothing', () => {
    const first = planEngineHistoryImport(history(rawWeek('2026-W47'), rawWeek('2026-W48')), [], now)
    expect(first.added).toEqual(['2026-11-16', '2026-11-23'])
    expect(first.upserts.map((u) => [u.id, u.updatedAt])).toEqual([
      ['2026-11-16', now],
      ['2026-11-23', now],
    ])
    const stored = [...first.upserts, { ...first.upserts[0]!, id: '2026-06-29', week: '2026-06-29' }]
    const again = planEngineHistoryImport(history(rawWeek('2026-W47'), rawWeek('2026-W48')), stored, now + 1)
    expect(again).toMatchObject({ upserts: [], added: [], changed: [], unchanged: 2 })
    const changed = planEngineHistoryImport(
      history(rawWeek('2026-W47'), rawWeek('2026-W48', { mind: 50, me: 50 })),
      stored,
      now + 2,
    )
    expect(changed.changed).toEqual(['2026-11-23'])
    expect(changed.upserts).toHaveLength(1)
    expect(changed.upserts[0]!.work.share).toEqual({ mind: 50, me: 50 })
  })
})

describe('precedence: plan engines win, history fills the weeks without', () => {
  const planWeek = (week: string, engines?: unknown): LifeWeek =>
    ({
      id: week,
      week,
      plan: {
        version: 1,
        week,
        focus: [],
        rules: [],
        checkins: [],
        tasks: [],
        sundayCheck: [],
        trackers: [],
        ...(engines ? { engines } : {}),
      } as unknown as LifePlan,
      importedAt: 0,
      updatedAt: 0,
    }) as LifeWeek
  const rows: LifeEngineWeek[] = planEngineHistoryImport(
    history(rawWeek('2026-W47', { relationships: 70, system: 30 }), rawWeek('2026-W48', { mind: 60, me: 40 })),
    [],
    1,
  ).upserts
  const planEngines = { attention: { career: 80, me: 20 }, lens: 'mind', lensNote: 'n' }

  it('weekAttention: plan > history > null', () => {
    expect(weekAttention(planWeek('2026-11-23', planEngines), rows[1])).toMatchObject({
      source: 'plan',
      engines: { attention: { career: 80, me: 20 }, lens: 'mind' },
    })
    expect(weekAttention(planWeek('2026-11-23'), rows[1])).toEqual({
      source: 'history',
      engines: { attention: { mind: 60, me: 40 }, lens: null, lensNote: '' },
    })
    expect(weekAttention(undefined, rows[0])?.source).toBe('history')
    expect(weekAttention(planWeek('2026-11-23'), undefined)).toBeNull()
    expect(historyEngines({ ...rows[0]!, work: { lines: 0, share: {} } })).toBeNull()
  })

  it('health and talk selectors, oldest first', () => {
    expect(healthWeeks([rows[1]!, rows[0]!]).map((w) => [w.week, w.health.climbs])).toEqual([
      ['2026-11-16', 2],
      ['2026-11-23', 2],
    ])
    const talky = { ...rows[0]!, talk: { messages: 5, share: { mind: 100 } } }
    expect(talkWeeks([rows[1]!, talky])).toEqual([{ week: '2026-11-16', messages: 5, share: { mind: 100 } }])
  })

  it('attentionLine falls back to the history, without a lens', () => {
    expect(attentionLine(planWeek('2026-11-23'), null, rows[1])).toBe('Attenzione: Mind 60% · Me 40%')
    expect(attentionLine(planWeek('2026-11-23', planEngines), null, rows[1])).toBe(
      'Attenzione: Career 80% · Me 20% · Lente: Mind',
    )
  })

  it('attentionBars: past weeks without a plan get a history bar', () => {
    const bars = attentionBars([planWeek('2026-11-23', planEngines), planWeek('2026-11-30')], 8, rows)
    expect(bars.map((b) => [b.week, b.source])).toEqual([
      ['2026-11-16', 'history'],
      ['2026-11-23', 'plan'],
      ['2026-11-30', null],
    ])
    expect(bars[0]!.segments.map((s) => s.key)).toEqual(['relationships', 'system'])
    expect(bars[1]!.segments.map((s) => s.key)).toEqual(['career', 'me'])
    expect(bars[2]!.hasEngines).toBe(false)
  })
})

describe('restored: describe(normalizeEngineWeek', () => {
  describe('normalizeEngineWeek (pulled rows)', () => {
    it('keeps a good row and refuses a malformed one', () => {
      const row = planEngineHistoryImport(history(rawWeek('2026-W48')), [], 5).upserts[0]!
      expect(normalizeEngineWeek(row)).toEqual(row)
      expect(normalizeEngineWeek({ ...row, id: '2026-11-24' })).toBeNull() // not a Monday
      expect(normalizeEngineWeek({ ...row, work: { lines: 1, share: { bogus: 5 } } })).toBeNull()
      expect(normalizeEngineWeek(null)).toBeNull()
    })
  })
})
