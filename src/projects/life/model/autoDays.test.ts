// HB-AUTO2: the per-day count files (Notion sessions, chats reached), the link and the import plan.
// Invented counts only.
import { describe, expect, it } from 'vitest'
import {
  autoDaysTotals,
  changedAutoDays,
  decodeAutoParam,
  encodeAutoParam,
  mergeAutoDays,
  parseAutoFileJson,
  planAutoImport,
  type AutoFileDay,
} from './autoDays'
import { chunkAutoDays } from './autoDays'
import { normalizeAutoDay } from './autoDays'
import { parseAutoPayloadJson } from './autoDays'

const sessionsFile = {
  version: 1,
  kind: 'sessions',
  today: '2026-12-17',
  days: { '2026-12-15': { climb: 1 }, '2026-12-16': { climb: 2, run: 1 } },
}
const reachFile = {
  version: 1,
  kind: 'reach',
  today: '2026-12-17',
  days: { '2026-12-15': 3, '2026-12-16': 0, '2026-12-17': 2 },
}

const ok = (text: string) => {
  const r = parseAutoFileJson(text)
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r
}

describe('the two files', () => {
  it('parses the sessions file: a missing sport is 0', () => {
    const r = ok(JSON.stringify(sessionsFile))
    expect(r.kind).toBe('sessions')
    expect(r.days).toEqual([
      { date: '2026-12-15', data: { climb: 1, run: 0 } },
      { date: '2026-12-16', data: { climb: 2, run: 1 } },
    ])
  })

  it('refuses bad files with one error per problem', () => {
    expect(parseAutoFileJson('nope')).toEqual({ ok: false, errors: ['The file is not JSON'] })
    expect(parseAutoFileJson(JSON.stringify({ ...reachFile, version: 2 })).ok).toBe(false)
    expect(parseAutoFileJson(JSON.stringify({ ...reachFile, kind: 'names' })).ok).toBe(false)
    const bad = parseAutoFileJson(
      JSON.stringify({ ...sessionsFile, days: { '2026-13-01': { climb: 1 }, '2026-12-01': { climb: -1, swim: 1 } } }),
    )
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.errors).toHaveLength(3)
    const reach = parseAutoFileJson(JSON.stringify({ ...reachFile, days: { '2026-12-01': 'Person A' } }))
    expect(reach.ok).toBe(false)
  })

  it('merges both by day, per key', () => {
    const merged = mergeAutoDays(ok(JSON.stringify(sessionsFile)).days, ok(JSON.stringify(reachFile)).days)
    expect(merged).toEqual([
      { date: '2026-12-15', data: { climb: 1, run: 0, reach: 3 } },
      { date: '2026-12-16', data: { climb: 2, run: 1, reach: 0 } },
      { date: '2026-12-17', data: { reach: 2 } },
    ])
    expect(autoDaysTotals(merged)).toEqual({ sessionDays: 2, climb: 3, run: 1, reachDays: 3, reach: 5 })
  })

  it('parses the reach file: every day, 0 included', () => {
    const r = ok(JSON.stringify(reachFile))
    expect(r.days.map((d) => [d.date, d.data.reach])).toEqual([
      ['2026-12-15', 3],
      ['2026-12-16', 0],
      ['2026-12-17', 2],
    ])
  })
})

describe('--changed', () => {
  const day = (date: string, data: AutoFileDay['data']): AutoFileDay => ({ date, data })

  it('reach: only the changed days, plus today and yesterday', () => {
    const before = [day('2026-12-10', { reach: 1 }), day('2026-12-11', { reach: 2 }), day('2026-12-16', { reach: 3 })]
    const after = [
      day('2026-12-10', { reach: 1 }),
      day('2026-12-11', { reach: 4 }),
      day('2026-12-16', { reach: 3 }),
      day('2026-12-17', { reach: 1 }),
    ]
    expect(changedAutoDays('reach', before, after, '2026-12-17').map((d) => d.date)).toEqual([
      '2026-12-11',
      '2026-12-16',
      '2026-12-17',
    ])
  })

  it('sessions: a day gone from the file is sent as 0, today and yesterday always (0 when absent)', () => {
    const before = [day('2026-12-10', { climb: 1, run: 0 }), day('2026-12-12', { climb: 0, run: 1 })]
    const after = [day('2026-12-12', { climb: 0, run: 1 })]
    expect(changedAutoDays('sessions', before, after, '2026-12-17')).toEqual([
      day('2026-12-10', { climb: 0, run: 0 }),
      day('2026-12-16', { climb: 0, run: 0 }),
      day('2026-12-17', { climb: 0, run: 0 }),
    ])
    expect(changedAutoDays('sessions', after, after, '2026-12-13').map((d) => d.date)).toEqual([
      '2026-12-12',
      '2026-12-13',
    ])
  })
})

describe('the link', () => {
  const days = mergeAutoDays(ok(JSON.stringify(sessionsFile)).days, ok(JSON.stringify(reachFile)).days)

  it('round-trips through the hub parameter', async () => {
    const r = await decodeAutoParam(await encodeAutoParam(days))
    expect(r).toEqual({ ok: true, days })
  })

  it('splits a long history into parts of whole days, oldest first', async () => {
    const many: AutoFileDay[] = Array.from({ length: 400 }, (_, i) => ({
      date: new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10),
      data: { climb: i % 3, run: i % 2, reach: (i * 7) % 13 },
    }))
    const parts = await chunkAutoDays(many, 600)
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.flatMap((p) => p.days)).toEqual(many)
    for (const p of parts) expect(p.param.length).toBeLessThanOrEqual(600)
  })

  it('re-validates the payload: no unknown keys, no text', () => {
    expect(parseAutoPayloadJson(JSON.stringify({ v: 1, days: [{ date: '2026-12-01', name: 'A' }] })).ok).toBe(false)
    expect(parseAutoPayloadJson(JSON.stringify({ v: 1, days: [] })).ok).toBe(false)
    expect(parseAutoPayloadJson(JSON.stringify({ v: 1, days: [{ date: '2026-12-01', reach: 2 }] }))).toEqual({
      ok: true,
      days: [{ date: '2026-12-01', data: { reach: 2 } }],
    })
  })
})

describe('the import plan', () => {
  it('merges per key onto the stored day and writes only what changes', () => {
    const stored = [
      { id: '2026-12-15', data: { climb: 1, run: 0, reach: 3 }, updatedAt: 1 },
      { id: '2026-12-16', data: { reach: 5 }, updatedAt: 1 },
    ]
    const plan = planAutoImport(
      [
        { date: '2026-12-15', data: { climb: 1, run: 0 } }, // same sessions: unchanged, reach kept
        { date: '2026-12-16', data: { climb: 1, run: 0 } }, // sessions added next to the stored reach
        { date: '2026-12-17', data: { reach: 2 } },
      ],
      stored,
      9,
    )
    expect(plan.unchanged).toBe(1)
    expect(plan.changed).toEqual(['2026-12-16'])
    expect(plan.added).toEqual(['2026-12-17'])
    expect(plan.upserts).toEqual([
      { id: '2026-12-16', data: { reach: 5, climb: 1, run: 0 }, updatedAt: 9 },
      { id: '2026-12-17', data: { reach: 2 }, updatedAt: 9 },
    ])
  })

  it('refuses a malformed pulled row', () => {
    expect(normalizeAutoDay({ id: '2026-12-01', data: { reach: 2 }, updatedAt: 1 })).toMatchObject({ id: '2026-12-01' })
    expect(normalizeAutoDay({ id: '2026-12-01', data: { reach: 'x' }, updatedAt: 1 })).toBeNull()
    expect(normalizeAutoDay({ id: 'today', data: {}, updatedAt: 1 })).toBeNull()
  })
})
