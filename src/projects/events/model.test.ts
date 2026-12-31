import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EventItem } from './types'
import {
  areaOf,
  areaLabel,
  areaRank,
  isSpot,
  relativeTime,
  cadenceLabel,
  buildThingsAddUrl,
  categoryLabel,
  categoryOf,
  dayLabel,
  formatRange,
  groupByDay,
  compareInDay,
  savedGroups,
  inCategory,
  isKidsEvent,
  isNew,
  isLongRunning,
  isOngoingNow,
  isOver,
  isSparseSeries,
  localDay,
  nextSeriesDay,
  romeDate,
  safeHttpUrl,
  shortDay,
  startedRank,
  groupByWeek,
  isoWeekNumber,
  weekStart,
  fetchEventsFile,
  happensBetween,
  nextRealDate,
  readEventsText,
  isValidEvent,
} from './model'
import type { DayGroup } from './model'

// Sat 10 Oct 2026, 12:00 in Rome.
const NOW = Date.parse('2026-10-10T10:00:00Z')

const ev = (over: Partial<EventItem> = {}): EventItem => ({
  id: 'e1',
  title: 'Concerto',
  start: '2026-10-10T20:30:00+02:00',
  end: null,
  allDay: false,
  ongoing: false,
  venue: null,
  city: 'Trento',
  url: 'https://example.org/e/1',
  source: 'a',
  sources: ['a'],
  category: 'concerts',
  tags: ['concerts'],
  description: '',
  summary: '',
  image: null,
  occurrences: 1,
  fetchedAt: '2026-10-10T10:00:00Z',
  ...over,
})

describe('categories and tags', () => {
  it('unknown category ids (newer crawler) behave like other', () => {
    expect(categoryOf(ev({ category: 'quidditch' }))).toBe('other')
    expect(categoryLabel('quidditch')).toBe('Altro')
  })

  it('kids events are detected by tag, tolerating a missing tags array', () => {
    expect(isKidsEvent(ev({ tags: ['theatre', 'kids'] }))).toBe(true)
    expect(isKidsEvent({ ...ev(), tags: undefined } as unknown as EventItem)).toBe(false)
  })

  it('a category chip matches the primary category or any tag', () => {
    const e = ev({ category: 'talks', tags: ['talks', 'creative'] })
    expect(inCategory(e, 'talks')).toBe(true)
    expect(inCategory(e, 'creative')).toBe(true)
    expect(inCategory(e, 'theatre')).toBe(false)
  })
})

describe('areas', () => {
  it('uses the event area; older files derive it from the city', () => {
    expect(areaOf(ev({ area: 'veneto' }))).toBe('veneto')
    expect(areaOf(ev({ city: 'Bolzano' }))).toBe('alto-adige')
  })
})

it('area, ring and series helpers', () => {
  expect(areaLabel('alto-adige')).toBe('Alto Adige')
  expect(areaLabel('mars')).toBe('mars')
  expect(areaRank('trentino')).toBeLessThan(areaRank('veneto'))
  expect(areaRank('mars')).toBeGreaterThan(areaRank('abroad'))
  expect(isSpot(ev({ ring: 'spot' }))).toBe(true)
  const s = { id: 's', cadence: 'weekly', weekday: 3, count: 4, next: [] }
  expect(cadenceLabel({ series: s })).toBe('ogni giovedì')
  expect(cadenceLabel({ series: { ...s, cadence: 'monthly', weekday: null } })).toBe('ogni mese')
  expect(cadenceLabel({ series: { ...s, cadence: 'biweekly' } })).toBe('ogni 2 settimane · giovedì')
  expect(cadenceLabel({})).toBeNull()
  expect(relativeTime('2026-10-10T09:30:00Z', NOW)).toBe('30 minuti fa')
  expect(relativeTime('2026-10-05T10:00:00Z', NOW)).toBe('5 giorni fa')
})

describe('safeHttpUrl', () => {
  it('passes http(s) only, null for scripts, other schemes and junk', () => {
    expect(safeHttpUrl('https://example.org/a?b=1')).toBe('https://example.org/a?b=1')
    for (const bad of [
      'JaVaScRiPt:alert(1)',
      'data:text/html,<script>',
      'file:///etc/passwd',
      'things:///add',
      '',
      'not a url',
      null,
    ])
      expect(safeHttpUrl(bad)).toBeNull()
  })
})

it('romeDate is the Rome calendar day, localDay the first 10 chars of the event string', () => {
  expect(romeDate(Date.parse('2026-10-10T22:30:00Z'))).toBe('2026-10-11')
  expect(romeDate(Date.parse('2026-10-10T21:30:00Z'))).toBe('2026-10-10')
  expect(localDay('2026-10-10T23:59:00+02:00')).toBe('2026-10-10')
})

describe('isOver / isOngoingNow', () => {
  it('timed with an end: over at the end', () => {
    const e = ev({ start: '2026-10-10T09:00:00+02:00', end: '2026-10-10T11:00:00+02:00' })
    expect(isOver(e, Date.parse('2026-10-10T08:59:00Z'))).toBe(false) // 10:59 Rome
    expect(isOver(e, Date.parse('2026-10-10T09:00:00Z'))).toBe(true)
    expect(isOngoingNow(e, Date.parse('2026-10-10T08:00:00Z'))).toBe(true)
    expect(isOngoingNow(e, Date.parse('2026-10-10T06:00:00Z'))).toBe(false) // not started
  })

  it('timed without an end stays until the end of its start day (does not vanish as it starts)', () => {
    const e = ev({ start: '2026-10-10T09:00:00+02:00', end: null })
    expect(isOver(e, NOW)).toBe(false)
    expect(isOver(e, Date.parse('2026-10-10T21:59:00Z'))).toBe(false) // 23:59 Rome
    expect(isOver(e, Date.parse('2026-10-10T22:00:00Z'))).toBe(true) // 00:00 next day
  })

  it('all-day: the last day is inclusive', () => {
    const e = ev({ allDay: true, start: '2026-10-08T00:00:00+02:00', end: '2026-10-10T00:00:00+02:00' })
    expect(isOver(e, NOW)).toBe(false)
    expect(isOver(e, Date.parse('2026-10-10T22:30:00Z'))).toBe(true) // 11 Oct in Rome
    expect(isOngoingNow(e, NOW)).toBe(true)
    expect(isOngoingNow(e, Date.parse('2026-10-07T12:00:00Z'))).toBe(false)
  })

  it('ignores the stale `ongoing` flag of the file', () => {
    expect(isOngoingNow(ev({ ongoing: true, start: '2026-10-20T20:00:00+02:00' }), NOW)).toBe(false)
  })
})

describe('series', () => {
  const weekly = ev({
    allDay: true,
    start: '2026-09-01T00:00:00+02:00',
    end: '2026-12-29T00:00:00+01:00',
    occurrences: 18,
  })
  it('sparse: fewer than one date every two days', () => {
    expect(isSparseSeries(weekly)).toBe(true)
  })
  it('a near-daily folded record is an exhibition, not a series', () => {
    expect(
      isSparseSeries(
        ev({ allDay: true, start: '2026-09-01T00:00:00+02:00', end: '2026-09-30T00:00:00+02:00', occurrences: 26 }),
      ),
    ).toBe(false)
  })
  it('single occurrences and missing counts are not series', () => {
    expect(isSparseSeries({ ...ev(), occurrences: undefined } as unknown as EventItem)).toBe(false)
  })
  it('nextSeriesDay: the start while it is in the future', () => {
    expect(nextSeriesDay({ ...weekly, start: '2026-10-20T00:00:00+02:00' }, NOW)).toBe('2026-10-20')
  })
  it('nextSeriesDay: estimates the cadence from the span, never past the last day', () => {
    // 2026-09-01 .. 2026-12-29 is 119 days / 17 gaps = 7-day step; Tuesdays.
    expect(nextSeriesDay(weekly, NOW)).toBe('2026-10-13')
    expect(nextSeriesDay(weekly, Date.parse('2027-03-01T12:00:00Z'))).toBe('2026-12-29')
  })
  it('isLongRunning: started before today, still on, not a sparse series', () => {
    const show = ev({ allDay: true, start: '2026-09-01T00:00:00+02:00', end: '2026-10-31T00:00:00+01:00' })
    expect(isLongRunning(show, NOW)).toBe(true)
    expect(isLongRunning(weekly, NOW)).toBe(false)
    expect(isLongRunning(ev(), NOW)).toBe(false) // starts today
  })
})

describe('formatting', () => {
  it('formatRange: timed, with end, all-day span, year change', () => {
    expect(formatRange(ev())).toBe('sab 10 ott, 20:30')
    expect(formatRange(ev({ end: '2026-10-10T22:00:00+02:00' }))).toBe('sab 10 ott, 20:30–22:00')
    expect(formatRange(ev({ end: '2026-10-11T01:00:00+02:00' }))).toBe('sab 10 ott, 20:30 – dom 11 ott, 01:00')
    expect(formatRange(ev({ allDay: true, start: '2026-10-10T00:00:00+02:00' }))).toBe('sab 10 ott')
    expect(
      formatRange(ev({ allDay: true, start: '2026-05-16T00:00:00+02:00', end: '2026-10-18T00:00:00+02:00' })),
    ).toBe('16 mag – 18 ott')
    expect(
      formatRange(ev({ allDay: true, start: '2026-12-20T00:00:00+01:00', end: '2027-01-10T00:00:00+01:00' })),
    ).toBe('20 dic 2026 – 10 gen 2027')
  })

  it('dayLabel: Oggi, Domani, else the short date', () => {
    expect(dayLabel('2026-10-10', NOW)).toBe('Oggi')
    expect(dayLabel('2026-10-11', NOW)).toBe('Domani')
    expect(dayLabel('2026-10-13', NOW)).toBe('Mar 13 ott')
    expect(shortDay('2026-10-13')).toBe('mar 13 ott')
  })
})

describe('groupByDay', () => {
  it('groups by listing day, in day order, keeping order within a day', () => {
    const a = ev({ id: 'a', start: '2026-10-12T20:00:00+02:00' })
    const b = ev({ id: 'b', start: '2026-10-10T21:00:00+02:00' })
    const c = ev({ id: 'c', start: '2026-10-10T19:00:00+02:00' })
    const groups = groupByDay([a, b, c], NOW)
    expect(groups.map((g) => [g.key, g.label, g.events.map((e) => e.id)])).toEqual([
      ['2026-10-10', 'Oggi', ['b', 'c']],
      ['2026-10-12', 'Lun 12 ott', ['a']],
    ])
  })
  it('a running weekly series is listed under its next date', () => {
    const weekly = ev({
      id: 's',
      allDay: true,
      start: '2026-09-01T00:00:00+02:00',
      end: '2026-12-29T00:00:00+01:00',
      occurrences: 18,
    })
    expect(groupByDay([weekly], NOW)[0]?.key).toBe('2026-10-13')
  })
})

describe('buildThingsAddUrl', () => {
  const parse = (url: string) => {
    const u = new URL(url.replace('things:///', 'things://x/'))
    return { title: u.searchParams.get('title'), notes: u.searchParams.get('notes'), when: u.searchParams.get('when') }
  }

  it('when is the start day when it is in the future', () => {
    const p = parse(buildThingsAddUrl(ev({ start: '2026-10-20T20:30:00+02:00' }), NOW))
    expect(p.when).toBe('2026-10-20')
    expect(p.title).toBe('Concerto')
  })

  it('when is today for ongoing or same-day events', () => {
    expect(parse(buildThingsAddUrl(ev({ start: '2026-09-01T00:00:00+02:00', allDay: true }), NOW)).when).toBe(
      '2026-10-10',
    )
    expect(parse(buildThingsAddUrl(ev(), NOW)).when).toBe('2026-10-10')
  })

  it('notes: range, place, clipped summary and only a safe URL', () => {
    const p = parse(buildThingsAddUrl(ev({ venue: 'Sala', summary: 'x'.repeat(300), url: 'javascript:alert(1)' }), NOW))
    const lines = (p.notes ?? '').split('\n')
    expect(lines[0]).toBe('sab 10 ott, 20:30')
    expect(lines[1]).toBe('Sala · Trento')
    expect(lines[2]?.length).toBe(200)
    expect(lines[2]?.endsWith('…')).toBe(true)
    expect(lines).toHaveLength(3) // the javascript: URL is left out
  })

  it('encodes awkward titles', () => {
    expect(parse(buildThingsAddUrl(ev({ title: 'Rock & Roll #1 100%' }), NOW)).title).toBe('Rock & Roll #1 100%')
  })
})

describe('weeks', () => {
  const g = (key: string): DayGroup => ({ key, label: key, events: [{ id: key } as EventItem] })
  const now = Date.parse('2026-10-06T10:00:00+02:00') // Tuesday

  it('weekStart is the Monday, across a month boundary and on Sunday', () => {
    expect(weekStart('2026-10-11')).toBe('2026-10-05')
    expect(weekStart('2026-11-01')).toBe('2026-10-26')
  })

  it('isoWeekNumber follows ISO 8601', () => {
    expect(isoWeekNumber('2026-12-28')).toBe(53)
    expect(isoWeekNumber('2027-01-04')).toBe(1)
  })

  it('groups days into weeks and labels this/next week', () => {
    const w = groupByWeek([g('open-now'), g('2026-10-06'), g('2026-10-11'), g('2026-10-12'), g('2026-10-20')], now)
    expect(w.map((x) => [x.key, x.label, x.count])).toEqual([
      ['open-now', 'open-now', 1],
      ['2026-10-05', 'Questa settimana', 2],
      ['2026-10-12', 'Prossima settimana', 1],
      ['2026-10-19', 'Settimana 43 · 19 ott – 25 ott', 1],
    ])
  })
})

describe('fetchEventsFile validation', () => {
  afterEach(() => vi.unstubAllGlobals())
  const respond = (body: unknown) =>
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { status: 200 }))

  it('isValidEvent needs id, title and a parseable start', () => {
    expect(isValidEvent(ev())).toBe(true)
    expect(isValidEvent(ev({ start: 'nope' }))).toBe(false)
    expect(isValidEvent({ id: 'x', title: 3, start: '2026-10-10' })).toBe(false)
    expect(isValidEvent(null)).toBe(false)
  })

  it('drops malformed events and keeps the good ones', async () => {
    respond({ schemaVersion: 1, sources: [], events: [ev(), null, { id: 'x' }, ev({ id: 'e2', start: 'bad' })] })
    const out = await fetchEventsFile('/')
    expect(out.kind).toBe('ok')
    if (out.kind === 'ok') expect(out.file.events.map((e) => e.id)).toEqual(['e1'])
  })
})

describe('isNew', () => {
  const since = Date.parse('2026-10-05T10:00:00Z')
  it('is true only for events first seen after the previous visit', () => {
    expect(isNew({ firstSeen: '2026-10-06T04:00:00Z' }, since)).toBe(true)
    expect(isNew({ firstSeen: '2026-10-05T10:00:00Z' }, since)).toBe(false)
  })
  it('first visit (no baseline) and events without firstSeen are never new', () => {
    expect(isNew({ firstSeen: '2026-10-06T04:00:00Z' }, null)).toBe(false)
    expect(isNew({}, since)).toBe(false)
  })
})

describe('compareInDay', () => {
  const day = (over: Partial<EventItem>) => ev({ start: '2026-10-12T20:00:00+02:00', ...over })
  const order = (list: EventItem[], favs: string[]) =>
    groupByDay(list, NOW, compareInDay(favs))[0]?.events.map((e) => e.id)
  it('ring first: home, near, spot, no ring last', () => {
    const list = [
      day({ id: 'none', category: 'nerd' }),
      day({ id: 'spot', ring: 'spot', category: 'nerd' }),
      day({ id: 'near', ring: 'near', category: 'nerd' }),
      day({ id: 'home', ring: 'home', category: 'nerd' }),
    ]
    expect(order(list, ['nerd'])).toEqual(['home', 'near', 'spot', 'none'])
  })
  it('then favourite categories (or tags) before the rest, then start, then title', () => {
    const list = [
      day({ id: 'c-late', ring: 'home', category: 'concerts', start: '2026-10-12T18:00:00+02:00' }),
      day({ id: 'n-late', ring: 'home', category: 'nerd', start: '2026-10-12T22:00:00+02:00' }),
      day({ id: 'n-b', ring: 'home', category: 'nerd', title: 'B' }),
      day({ id: 'n-a', ring: 'home', category: 'nerd', title: 'A' }),
      day({ id: 'tagged', ring: 'home', category: 'concerts', tags: ['nerd'], start: '2026-10-12T23:00:00+02:00' }),
    ]
    expect(order(list, ['nerd'])).toEqual(['n-a', 'n-b', 'n-late', 'tagged', 'c-late'])
  })
  it('never moves an event to another day', () => {
    const list = [day({ id: 'a', ring: 'spot' }), day({ id: 'b', ring: 'home', start: '2026-10-13T10:00:00+02:00' })]
    expect(groupByDay(list, NOW, compareInDay([])).map((g) => g.events.map((e) => e.id))).toEqual([['a'], ['b']])
  })
})

describe('savedGroups', () => {
  it('upcoming by date ascending, past last in one group, most recent past first', () => {
    const list = [
      ev({ id: 'p1', start: '2026-10-01T20:00:00+02:00', end: '2026-10-01T22:00:00+02:00' }),
      ev({ id: 'p2', start: '2026-10-05T20:00:00+02:00', end: '2026-10-05T22:00:00+02:00' }),
      ev({ id: 'f2', start: '2026-10-20T20:00:00+02:00' }),
      ev({ id: 'f1', start: '2026-10-12T20:00:00+02:00' }),
    ].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    const groups = savedGroups(list, NOW)
    expect(groups.map((g) => [g.key, g.events.map((e) => e.id)])).toEqual([
      ['2026-10-12', ['f1']],
      ['2026-10-20', ['f2']],
      ['past', ['p2', 'p1']],
    ])
  })
  it('the past group is its own week bucket', () => {
    const weeks = groupByWeek(
      savedGroups(
        [
          ev({ id: 'p', start: '2026-10-05T20:00:00+02:00', end: '2026-10-05T22:00:00+02:00' }),
          ev({ id: 'f', start: '2026-10-12T20:00:00+02:00' }),
        ],
        NOW,
      ),
      NOW,
    )
    expect(weeks.map((w) => w.key)).toEqual(['2026-10-12', 'past'])
  })
})

describe('readEventsText: only a whole, known file is "ok"', () => {
  const whole = JSON.stringify({ schemaVersion: 1, generatedAt: '2026-10-10T04:00:00Z', sources: [], events: [ev()] })
  it.each([
    ['whole', whole, 'ok'],
    ['cut half way', whole.slice(0, whole.length / 2), 'offline'],
    ['empty body', '', 'offline'],
    ['null', 'null', 'offline'],
    ['without its events', '{"schemaVersion":1,"sources":[]}', 'offline'],
    ['a schema this app does not know', '{"schemaVersion":2,"sources":[],"events":[]}', 'offline'],
    ['the page itself instead of the file', '<!doctype html><html></html>', 'missing'],
  ])('%s', (_name, text, kind) => expect(readEventsText(text).kind).toBe(kind))
})

describe('a folded series with its real dates', () => {
  // Tuesdays, but not 13 and 20 October.
  const series = ev({
    allDay: true,
    start: '2026-10-06T00:00:00+02:00',
    end: '2026-12-29T00:00:00+01:00',
    occurrences: 10,
    dates: ['2026-10-06T20:30:00+02:00', '2026-10-27T20:30:00+01:00', '2026-11-03T20:30:00+01:00'],
  })
  it('the next date is a real one, not a guess on the rhythm', () => {
    expect(nextRealDate(series, NOW)).toBe('2026-10-27T20:30:00+01:00')
    expect(groupByDay([series], NOW)[0]?.key).toBe('2026-10-27')
  })
  it.each([
    ['2026-10-12', '2026-10-25', false],
    ['2026-10-26', '2026-11-01', true],
  ])('happens between %s and %s: %s', (from, to, yes) => expect(happensBetween(series, from, to)).toBe(yes))
})

describe('groupByWeek counts', () => {
  it('counts the whole days even when the list is cut', () => {
    const at = (id: string, day: string) => ev({ id, start: `2026-10-${day}T20:00:00+02:00` })
    const whole = groupByDay([at('a', '12'), at('b', '12'), at('c', '13')], NOW)
    const cut = [{ ...(whole[0] as DayGroup), events: [at('a', '12')] }]
    expect(groupByWeek(cut, NOW, whole)[0]?.count).toBe(3)
  })
})

describe('startedRank (today: what can still be reached comes first)', () => {
  const at = Date.parse('2026-10-10T16:00:00Z') // 18:00 in Rome
  it.each([
    ['tonight', { start: '2026-10-10T20:30:00+02:00' }, 0],
    ['no time', { start: '2026-10-10T00:00:00+02:00', allDay: true }, 1],
    ['this afternoon', { start: '2026-10-10T15:00:00+02:00' }, 2],
    ['an exhibition open since a week', { start: '2026-10-03T00:00:00+02:00', allDay: true }, 2],
    [
      'a series that meets tonight',
      {
        start: '2026-10-03T00:00:00+02:00',
        allDay: true,
        dates: ['2026-10-03T21:00:00+02:00', '2026-10-10T21:00:00+02:00'],
        occurrences: 2,
      },
      0,
    ],
  ])('%s', (_, over, rank) => {
    expect(startedRank(over as EventItem, at)).toBe(rank)
  })
})
