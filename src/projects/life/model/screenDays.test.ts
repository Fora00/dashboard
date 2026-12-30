import { describe, expect, it } from 'vitest'
import type { LifeScreenDay, LifeScreenDayData } from '../../../lib/db'
import { measuredWeekEvidence } from '../../habits/habitMeasure'
import {
  changedScreenDays,
  decodeScreenParam,
  encodeScreenParam,
  measuredSundayAnswers,
  parseScreenFileJson,
  planScreenImport,
  screenDaysIn,
  screenStats,
  type ScreenFileDay,
} from './screenDays'
import { appsEvidence } from '../../habits/habitMeasure'
import { withMoney } from '../../habits/habitMeasure'
import { categoryMoves } from './screenDays'
import { chunkScreenDays } from './screenDays'
import { normalizeScreenDay } from './screenDays'
import { screenExportLines } from './screenDays'

// Invented figures only.
const data = (over: Partial<LifeScreenDayData> = {}): LifeScreenDayData => ({
  partial: false,
  mac: 3600,
  iphone: 7200,
  ipad: 0,
  night: 600,
  claude: { active: 1800, messages: 10, sessions: 2, night_messages: 1, projects: { alfa: 1200, beta: 600 } },
  categories: { social: { mac: 0, iphone: 3000, ipad: 0 }, video: { mac: 1200, iphone: 0, ipad: 0 } },
  apps: { iphone: { Fotogram: 3000, Chatto: 1200 }, ipad: {}, mac: { Browser: 3000 }, web: {} },
  ...over,
})

const file = (days: { date: string; d?: Partial<LifeScreenDayData> }[]) =>
  JSON.stringify({
    version: 1,
    generated: '2030-01-08T10:00:00',
    first: days[0]?.date,
    days: days.map(({ date, d }) => ({ date, ...data(d) })),
  })

describe('parseScreenFileJson', () => {
  it('reads a valid file, sorts days, defaults the iPad', () => {
    const raw = JSON.parse(file([{ date: '2030-01-02' }, { date: '2030-01-01' }]))
    delete raw.days[0].ipad
    delete raw.days[0].apps.ipad
    const r = parseScreenFileJson(JSON.stringify(raw))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.days.map((d) => d.date)).toEqual(['2030-01-01', '2030-01-02'])
      expect(r.days[1]!.data.ipad).toBe(0)
      expect(r.days[1]!.data.apps.ipad).toEqual({})
    }
  })

  it('refuses a wrong version, bad dates, duplicates and bad numbers, one error per problem', () => {
    expect(parseScreenFileJson('{"version":2,"days":[]}').ok).toBe(false)
    expect(parseScreenFileJson('nope').ok).toBe(false)
    const raw = JSON.parse(file([{ date: '2030-01-01' }, { date: '2030-01-01' }, { date: '2030-13-01' }]))
    raw.days[0].mac = -5
    raw.days[1].apps.iphone.Fotogram = 1.5
    const r = parseScreenFileJson(JSON.stringify(raw))
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.errors.some((e) => e.includes('appears twice'))).toBe(true)
      expect(r.errors.some((e) => e.includes('days[2].date'))).toBe(true)
      expect(r.errors.some((e) => e.includes('.mac'))).toBe(true)
      expect(r.errors.some((e) => e.includes('Fotogram'))).toBe(true)
    }
  })
})

const days = (list: [string, Partial<LifeScreenDayData>?][]): ScreenFileDay[] =>
  list.map(([date, d]) => ({ date, data: data(d) }))

describe('link', () => {
  it('round-trips and re-validates', async () => {
    const ds = days([['2030-01-01'], ['2030-01-02', { mac: 10 }]])
    const r = await decodeScreenParam(await encodeScreenParam(ds))
    expect(r.ok && r.days).toEqual(ds)
    expect((await decodeScreenParam('not base64!')).ok).toBe(false)
  })
  it('--changed: changed days plus today and yesterday', () => {
    const before = days([['2030-01-01'], ['2030-01-02'], ['2030-01-03'], ['2030-01-04']])
    const after = days([['2030-01-01'], ['2030-01-02', { mac: 1 }], ['2030-01-03'], ['2030-01-04'], ['2030-01-05']])
    expect(changedScreenDays(before, after, '2030-01-05')).toEqual(['2030-01-02', '2030-01-04', '2030-01-05'])
  })

  it('chunks by whole days under the limit, oldest first', async () => {
    // Different apps each day, so the days don't compress into each other.
    const ds = days(
      Array.from({ length: 20 }, (_, i) => [
        `2030-01-${String(i + 1).padStart(2, '0')}`,
        {
          apps: {
            iphone: Object.fromEntries(
              Array.from({ length: 12 }, (_, j) => [`App${i}x${j}q${i * 7919 + j}`, 60 + i * 31 + j * 17]),
            ),
            ipad: {},
            mac: {},
            web: {},
          },
        },
      ]),
    )
    const one = await encodeScreenParam(ds.slice(0, 1))
    const chunks = await chunkScreenDays(ds, one.length * 3)
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks.flatMap((c) => c.days.map((d) => d.date))).toEqual(ds.map((d) => d.date))
    for (const c of chunks) expect(c.param.length).toBeLessThanOrEqual(one.length * 3)
  })
})

describe('planScreenImport', () => {
  it('upserts new and changed days only, never deletes, ignores key order', () => {
    const stored: LifeScreenDay[] = [
      { id: '2030-01-01', data: data(), updatedAt: 1 },
      { id: '2030-01-02', data: data(), updatedAt: 1 },
      { id: '2029-12-31', data: data(), updatedAt: 1 },
    ]
    const reordered = JSON.parse(JSON.stringify({ ...data(), mac: 3600 })) as LifeScreenDayData
    const plan = planScreenImport(
      [
        { date: '2030-01-01', data: reordered },
        { date: '2030-01-02', data: data({ iphone: 1 }) },
        { date: '2030-01-03', data: data() },
      ],
      stored,
      5,
    )
    expect(plan.unchanged).toBe(1)
    expect(plan.changed).toEqual(['2030-01-02'])
    expect(plan.added).toEqual(['2030-01-03'])
    expect(plan.upserts.map((u) => u.id)).toEqual(['2030-01-02', '2030-01-03'])
    expect(plan.upserts[0]!.updatedAt).toBe(5)
  })

  it('normalizeScreenDay refuses a malformed pulled row', () => {
    expect(normalizeScreenDay({ id: '2030-01-01', data: data(), updatedAt: 1 })).not.toBeNull()
    expect(normalizeScreenDay({ id: '2030-01-01', data: { mac: 'x' }, updatedAt: 1 })).toBeNull()
    expect(normalizeScreenDay({ id: 'bad', data: data(), updatedAt: 1 })).toBeNull()
  })
})

describe('stats, Sunday answers, export', () => {
  const rows: LifeScreenDay[] = [
    {
      id: '2030-01-07',
      data: data({ apps: { iphone: { Fotogram: 3600 }, ipad: {}, mac: {}, web: {} } }),
      updatedAt: 1,
    },
    {
      id: '2030-01-08',
      data: data({ apps: { iphone: { fotogram: 600, Chatto: 60 }, ipad: {}, mac: {}, web: {} } }),
      updatedAt: 1,
    },
    { id: '2029-12-31', data: data({ categories: { social: { mac: 0, iphone: 9000, ipad: 0 } } }), updatedAt: 1 },
  ]
  const week = screenDaysIn(rows, '2030-01-07', '2030-01-13')
  it('totals and per-day averages over the measured days only', () => {
    const s = screenStats(week)
    expect(s.days).toBe(2)
    expect(s.avg.iphone).toBe(7200)
    expect(s.total.claude).toBe(3600)
    expect(s.projects.alfa).toBe(2400)
  })
  it('a partial day (in progress) stays out of the averages, but in the totals when asked', () => {
    const withToday = new Map(week)
    withToday.set('2030-01-09', { ...week.get('2030-01-08')!, partial: true, iphone: 60 })
    const s = screenStats(withToday)
    expect(s.days).toBe(2)
    expect(s.partialDays).toBe(1)
    expect(s.avg.iphone).toBe(7200)
    const all = screenStats(withToday, { includePartial: true })
    expect(all.days).toBe(3)
    expect(all.total.iphone).toBe(s.total.iphone + 60)
  })
  it('measured Sunday answers: iPhone minutes, limited apps always present', () => {
    const a = measuredSundayAnswers(week, ['Fotogram', 'Altra'])!
    expect(a).toMatchObject({ total: 240, avg: 120, days: 2 })
    expect(a.apps.find((x) => x.app === 'Fotogram')!.minutes).toBe(60)
    expect(a.apps.find((x) => x.app === 'Altra')!.minutes).toBe(0)
    // social 3000 s a day on the iPhone, video only on the Mac; every category question answered.
    expect(a.categories['screen-social']).toBe(100)
    expect(a.categories['screen-entertainment']).toBe(0)
    expect(Object.keys(a.categories)).toHaveLength(12)
    expect(measuredSundayAnswers(new Map(), [])).toBeNull()
  })

  it('totals and per-day averages over the measured days only', () => {
    const s = screenStats(week)
    expect(s.days).toBe(2)
    expect(s.avg.iphone).toBe(7200)
    expect(s.total.claude).toBe(3600)
    expect(s.projects.alfa).toBe(2400)
  })

  it('a partial day (in progress) stays out of the averages, but in the totals when asked', () => {
    const withToday = new Map(week)
    withToday.set('2030-01-09', { ...week.get('2030-01-08')!, partial: true, iphone: 60 })
    const s = screenStats(withToday)
    expect(s.days).toBe(2)
    expect(s.partialDays).toBe(1)
    expect(s.avg.iphone).toBe(7200)
    const all = screenStats(withToday, { includePartial: true })
    expect(all.days).toBe(3)
    expect(all.total.iphone).toBe(s.total.iphone + 60)
  })

  it('categories that moved vs the period before', () => {
    const moves = categoryMoves(screenStats(week), screenStats(screenDaysIn(rows, '2029-12-31', '2030-01-06')))
    expect(moves[0]).toMatchObject({ category: 'social', before: 9000, now: 3000 })
  })

  it('measured Sunday answers: iPhone minutes, limited apps always present', () => {
    const a = measuredSundayAnswers(week, ['Fotogram', 'Altra'])!
    expect(a).toMatchObject({ total: 240, avg: 120, days: 2 })
    expect(a.apps.find((x) => x.app === 'Fotogram')!.minutes).toBe(60)
    expect(a.apps.find((x) => x.app === 'Altra')!.minutes).toBe(0)
    // social 3000 s a day on the iPhone, video only on the Mac; every category question answered.
    expect(a.categories['screen-social']).toBe(100)
    expect(a.categories['screen-entertainment']).toBe(0)
    expect(Object.keys(a.categories)).toHaveLength(12)
    expect(measuredSundayAnswers(new Map(), [])).toBeNull()
  })

  it('a day in progress counts in the measured total, never in its average nor in the export averages', () => {
    const withToday = new Map(week)
    withToday.set('2030-01-09', data({ partial: true, iphone: 600 }))
    expect(measuredSundayAnswers(withToday, [])).toMatchObject({ total: 250, avg: 120, days: 2 })
    expect(measuredSundayAnswers(new Map([['2030-01-09', data({ partial: true })]]), [])!.avg).toBeNull()
    const md = screenExportLines(withToday, [{ app: 'Fotogram', minutes: 30 }]).join('\n')
    expect(md).toContain('Days measured: 2 (plus 1 still in progress, left out), data up to 2030-01-09')
    expect(md).toContain('iPhone 2h 00')
    expect(md).toContain('over on 1 of 2 days')
  })

  it('an old link never replaces a whole day with a part of it', () => {
    const stored = [{ id: '2030-01-07', data: data(), updatedAt: 1 }]
    const p = planScreenImport([{ date: '2030-01-07', data: data({ partial: true, iphone: 60 }) }], stored, 2)
    expect(p.upserts).toEqual([])
    expect(p.kept).toEqual(['2030-01-07'])
    // The other way round is the normal case: the day is over.
    const part = [{ id: '2030-01-07', data: data({ partial: true, iphone: 60 }), updatedAt: 1 }]
    expect(planScreenImport([{ date: '2030-01-07', data: data() }], part, 2).changed).toEqual(['2030-01-07'])
  })

  it('export block: per-day averages and the limits, totals only', () => {
    const lines = screenExportLines(week, [{ app: 'Fotogram', minutes: 30 }])
    expect(lines[0]).toBe('## Screen (measured)')
    expect(lines.join('\n')).toContain('Fotogram: 35 min/day (limit 30), over on 1 of 2 days')
    expect(screenExportLines(new Map(), [])).toEqual([])
  })

  it('totals and per-day averages over the measured days only', () => {
    const s = screenStats(week)
    expect(s.days).toBe(2)
    expect(s.avg.iphone).toBe(7200)
    expect(s.total.claude).toBe(3600)
    expect(s.projects.alfa).toBe(2400)
  })

  it('a partial day (in progress) stays out of the averages, but in the totals when asked', () => {
    const withToday = new Map(week)
    withToday.set('2030-01-09', { ...week.get('2030-01-08')!, partial: true, iphone: 60 })
    const s = screenStats(withToday)
    expect(s.days).toBe(2)
    expect(s.partialDays).toBe(1)
    expect(s.avg.iphone).toBe(7200)
    const all = screenStats(withToday, { includePartial: true })
    expect(all.days).toBe(3)
    expect(all.total.iphone).toBe(s.total.iphone + 60)
  })

  it('categories that moved vs the period before', () => {
    const moves = categoryMoves(screenStats(week), screenStats(screenDaysIn(rows, '2029-12-31', '2030-01-06')))
    expect(moves[0]).toMatchObject({ category: 'social', before: 9000, now: 3000 })
  })
})

describe('app limits from measured days', () => {
  const screen = new Map<string, LifeScreenDayData>([
    // Monday: 50 min on a 30 min limit = 2 extensions; Tuesday under; Wednesday 31 min = 1.
    ['2030-01-07', data({ apps: { iphone: { Fotogram: 50 * 60 }, ipad: {}, mac: {}, web: {} } })],
    ['2030-01-08', data({ apps: { iphone: { Fotogram: 10 * 60 }, ipad: {}, mac: {}, web: {} } })],
    ['2030-01-09', data({ apps: { iphone: { fotogram: 31 * 60 }, ipad: {}, mac: {}, web: {} } })],
  ])
  const limits = [{ app: 'Fotogram', minutes: 30 }]
  it('counts extensions per day, on their real day', () => {
    const e = measuredWeekEvidence(limits, screen, '2030-01-07')!
    expect(e.verified).toBe(3)
    expect(e.days).toEqual({ '2030-01-07': 2, '2030-01-08': 0, '2030-01-09': 1 })
    expect(e.apps[0]).toMatchObject({ weekly: 91, allowed: 90, extensions: 3 })
    expect(e.missing).toEqual([])
  })

  it('counts extensions per day, on their real day', () => {
    const e = measuredWeekEvidence(limits, screen, '2030-01-07')!
    expect(e.verified).toBe(3)
    expect(e.days).toEqual({ '2030-01-07': 2, '2030-01-08': 0, '2030-01-09': 1 })
    expect(e.apps[0]).toMatchObject({ weekly: 91, allowed: 90, extensions: 3 })
    expect(e.missing).toEqual([])
  })

  it('a week with no measured day falls back to the Sunday answer', () => {
    const apps = withMoney(new Map([['2030-01-14', [{ app: 'Fotogram', minutes: 7 * 30 + 16 }]]]), undefined, screen)
    expect(appsEvidence(limits, apps, '2030-01-14')!.verified).toBe(2)
    expect(appsEvidence(limits, apps, '2030-01-14')!.days).toBeUndefined()
    expect(appsEvidence(limits, apps, '2030-01-07')!.days).toBeDefined()
    expect(appsEvidence(limits, apps, '2030-01-21')).toBeNull()
  })
})
