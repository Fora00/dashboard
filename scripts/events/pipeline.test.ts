import { describe, expect, it } from 'vitest'
import type { Adapter, Event, RawEvent } from './types.ts'
import type { DropCounts } from './pipeline.ts'
import { saysCancelled } from './cancelled.ts'
import {
  dedup,
  effectiveEnd,
  HORIZON_DAYS,
  inWindow,
  isOngoing,
  LONG_SERIES,
  MAX_OCCURRENCES,
  midnightAllDay,
  sortEvents,
  stampFirstSeen,
  toEvents,
  withPlace,
} from './pipeline.ts'

const NOW = Date.parse('2026-10-10T10:00:00Z') // Sat 12:00 in Rome
const DAY = 86_400_000
const FETCHED = '2026-10-10T10:00:00Z'

const adapter = (over: Partial<Adapter> = {}): Adapter => ({
  id: 'src',
  name: 'Source',
  defaultCategory: 'other',
  run: async () => [],
  ...over,
})

const raw = (over: Partial<RawEvent> = {}): RawEvent => ({
  nativeId: 'n1',
  title: 'Serata giochi da tavolo',
  start: '2026-10-20T20:30:00+02:00',
  end: null,
  allDay: false,
  venue: null,
  city: 'Trento',
  url: 'https://example.org/e/1',
  description: '',
  ...over,
})

const event = (over: Partial<Event> = {}): Event => ({
  id: 'id1',
  title: 'Concerto',
  start: '2026-10-20T20:30:00+02:00',
  end: null,
  allDay: false,
  ongoing: false,
  venue: null,
  city: 'Trento',
  area: 'trentino',
  ring: 'home',
  url: 'https://example.org/e/1',
  source: 'a',
  sources: ['a'],
  category: 'concerts',
  tags: ['concerts'],
  description: '',
  summary: '',
  image: null,
  occurrences: 1,
  fetchedAt: FETCHED,
  ...over,
})

describe('window', () => {
  it('effectiveEnd: timed = end, else start', () => {
    expect(effectiveEnd({ start: '2026-10-20T20:00:00+02:00', end: '2026-10-20T22:00:00+02:00', allDay: false })).toBe(
      Date.parse('2026-10-20T22:00:00+02:00'),
    )
    expect(effectiveEnd({ start: '2026-10-20T20:00:00+02:00', end: null, allDay: false })).toBe(
      Date.parse('2026-10-20T20:00:00+02:00'),
    )
  })

  it('effectiveEnd: all-day = midnight after the LAST day (end is inclusive)', () => {
    expect(effectiveEnd({ start: '2026-10-20T00:00:00+02:00', end: '2026-10-22T00:00:00+02:00', allDay: true })).toBe(
      Date.parse('2026-10-23T00:00:00+02:00'),
    )
    expect(effectiveEnd({ start: '2026-10-25T00:00:00+02:00', end: null, allDay: true })).toBe(
      Date.parse('2026-10-26T00:00:00+01:00'),
    )
  })

  it('inWindow keeps a one-day grace after the end', () => {
    const e = { start: '2026-10-09T20:00:00+02:00', end: null, allDay: false }
    // ended ~16 h ago
    expect(inWindow(e, NOW)).toBe(true)
    const old = { start: '2026-10-05T20:00:00+02:00', end: null, allDay: false }
    expect(inWindow(old, NOW)).toBe(false)
  })

  it('inWindow stops at the horizon', () => {
    const inside = { start: new Date(NOW + (HORIZON_DAYS - 1) * DAY).toISOString(), end: null, allDay: false }
    const beyond = { start: new Date(NOW + (HORIZON_DAYS + 1) * DAY).toISOString(), end: null, allDay: false }
    expect(inWindow(inside, NOW)).toBe(true)
    expect(inWindow(beyond, NOW)).toBe(false)
    expect(inWindow(beyond, NOW, 540)).toBe(true) // a hand-curated source's own horizon
  })

  it('isOngoing: started and not yet over', () => {
    const span = { start: '2026-10-01T00:00:00+02:00', end: '2026-10-31T00:00:00+01:00', allDay: true }
    expect(isOngoing(span, NOW)).toBe(true)
    expect(isOngoing({ ...span, start: '2026-10-20T00:00:00+02:00' }, NOW)).toBe(false)
  })
})

describe('toEvents', () => {
  it('derives id, sources, ring, area, category and tags', () => {
    const [e] = toEvents(adapter({ id: 'ludimus' }), [raw()], NOW, FETCHED)
    expect(e).toMatchObject({
      source: 'ludimus',
      sources: ['ludimus'],
      ring: 'home',
      area: 'trentino',
      category: 'boardgames',
      occurrences: 1,
      fetchedAt: FETCHED,
      image: null,
    })
    expect(e?.id).toMatch(/^[0-9a-f]{16}$/)
    expect(e?.tags).toContain('boardgames')
  })

  it('drops an end before the start instead of publishing a backwards range (bibcom, mart)', () => {
    const [e] = toEvents(
      adapter(),
      [raw({ start: '2026-10-20T20:00:00+02:00', end: '2026-10-20T18:00:00+02:00' })],
      NOW,
      FETCHED,
    )
    expect(e?.end).toBeNull()
  })

  it('makes url and image absolute https; a non-absolute url drops the record (E8)', () => {
    const drops: DropCounts = new Map()
    const out = toEvents(
      adapter(),
      [
        raw({ nativeId: 'a', url: 'http://example.org/e/a', image: '/img/a.jpg' }),
        raw({ nativeId: 'b', url: 'https://example.org/e/b', image: 'javascript:alert(1)' }),
        raw({ nativeId: 'c', url: '/e/c' }),
        raw({ nativeId: 'd', url: 'javascript:alert(1)' }),
        raw({ nativeId: 'e', url: '' }),
      ],
      NOW,
      FETCHED,
      drops,
    )
    expect(out.map((e) => [e.url, e.image])).toEqual([
      ['https://example.org/e/a', 'https://example.org/img/a.jpg'],
      ['https://example.org/e/b', null],
    ])
    expect(drops.get('invalid-url')).toBe(3)
  })

  it('skips events without a title and events outside the window', () => {
    const out = toEvents(
      adapter(),
      [
        raw({ nativeId: 'a', title: '' }),
        raw({ nativeId: 'b', start: '2025-01-01T20:00:00+01:00' }),
        raw({ nativeId: 'c' }),
      ],
      NOW,
      FETCHED,
    )
    expect(out).toHaveLength(1)
  })

  it('collapses duplicate native ids of one adapter', () => {
    expect(toEvents(adapter(), [raw(), raw()], NOW, FETCHED)).toHaveLength(1)
  })

  it('normalises whitespace in title and venue, blank city becomes Trentino', () => {
    const [e] = toEvents(
      adapter(),
      [raw({ title: '  Serata   giochi  ', venue: '  Sala \n Rossa ', city: ' ' })],
      NOW,
      FETCHED,
    )
    expect(e?.title).toBe('Serata giochi')
    expect(e?.venue).toBe('Sala Rossa')
    expect(e?.city).toBe('Trentino')
  })

  it('summary defaults to the start of the description', () => {
    const [e] = toEvents(adapter(), [raw({ description: '<p>Prima riga.</p><p>Seconda.</p>' })], NOW, FETCHED)
    expect(e?.description).toBe('Prima riga.\n\nSeconda.')
    expect(e?.summary).toBe('Prima riga. Seconda.')
  })

  it('drop rules apply and are counted', () => {
    const drops: DropCounts = new Map()
    const out = toEvents(
      adapter(),
      [
        raw({ nativeId: 'a', title: 'Convocazione consiglio circoscrizione' }),
        raw({ nativeId: 'b', title: '...' }),
        raw({ nativeId: 'c' }),
      ],
      NOW,
      FETCHED,
      drops,
    )
    expect(out).toHaveLength(1)
    expect(drops.get('civic-notice')).toBe(1)
    expect(drops.get('no-title')).toBe(1)
  })

  describe('ring 2 (near) sources', () => {
    it('keep interests, drop the rest and kids', () => {
      const near = adapter({ ring: 'near' })
      const out = toEvents(
        near,
        [
          raw({ nativeId: 'a', title: 'Serata giochi da tavolo' }),
          raw({ nativeId: 'b', title: 'Assemblea condominiale' }),
          raw({ nativeId: 'c', title: 'Serata giochi da tavolo per bambini' }),
        ],
        NOW,
        FETCHED,
      )
      expect(out.map((e) => e.ring)).toEqual(['near'])
      expect(out).toHaveLength(1)
    })
  })

  describe('series folding', () => {
    const dates = (n: number) =>
      Array.from({ length: n }, (_, i) => {
        const day = String(12 + i).padStart(2, '0')
        return raw({
          nativeId: `o${i}`,
          seriesKey: 's1',
          start: `2026-10-${day}T20:00:00+02:00`,
          end: `2026-10-${day}T22:00:00+02:00`,
        })
      })

    it(`up to ${MAX_OCCURRENCES} dates stay separate`, () => {
      const out = toEvents(adapter(), dates(MAX_OCCURRENCES), NOW, FETCHED)
      expect(out).toHaveLength(MAX_OCCURRENCES)
      expect(out.every((e) => e.occurrences === 1)).toBe(true)
    })

    it('more dates fold into one all-day record from the first to the last day', () => {
      const out = toEvents(adapter(), dates(MAX_OCCURRENCES + 2), NOW, FETCHED)
      expect(out).toHaveLength(1)
      expect(out[0]).toMatchObject({
        allDay: true,
        occurrences: MAX_OCCURRENCES + 2,
        start: '2026-10-12T00:00:00+02:00',
        end: '2026-10-21T00:00:00+02:00',
      })
    })

    it('keeps the real dates, without the ones called off', () => {
      const d = dates(MAX_OCCURRENCES + 2).map((r, i) => (i === 1 ? { ...r, cancelled: true as const } : r))
      const [e] = toEvents(adapter(), d, NOW, FETCHED)
      expect(e?.occurrences).toBe(MAX_OCCURRENCES + 1)
      expect(e?.dates).toEqual(d.filter((r) => !r.cancelled).map((r) => r.start))
      expect(e?.cancelled).toBeUndefined()
    })

    it('a folded series keeps a stable id however the dates are ordered', () => {
      const d = dates(MAX_OCCURRENCES + 1)
      const a = toEvents(adapter(), d, NOW, FETCHED)[0]?.id
      const b = toEvents(adapter(), [...d].reverse(), NOW, FETCHED)[0]?.id
      expect(a).toBe(b)
    })

    it('a long series nothing classifies takes the adapter longSeriesCategory', () => {
      const series = Array.from({ length: LONG_SERIES }, (_, i) =>
        raw({
          nativeId: `o${i}`,
          seriesKey: 's',
          title: 'Qualcosa di speciale',
          start: `2026-10-${String(12 + i).padStart(2, '0')}T10:00:00+02:00`,
        }),
      )
      const [e] = toEvents(adapter({ longSeriesCategory: 'exhibitions' }), series, NOW, FETCHED)
      expect(e?.category).toBe('exhibitions')
      expect(e?.tags).toContain('exhibitions')
    })
  })
})

describe('dedup', () => {
  it('merges the same title + day + city from two sources, keeping the richer record', () => {
    const a = event({ id: 'a', source: 'a', sources: ['a'], image: null, venue: null })
    const b = event({
      id: 'b',
      source: 'b',
      sources: ['b'],
      image: 'https://img/x.jpg',
      venue: 'Sala',
      end: '2026-10-20T22:00:00+02:00',
    })
    const out = dedup([a, b])
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ id: 'b', image: 'https://img/x.jpg', venue: 'Sala', sources: ['a', 'b'] })
  })

  it('fills the gaps of the kept record from the duplicate', () => {
    const rich = event({
      id: 'rich',
      end: '2026-10-20T22:00:00+02:00',
      venue: 'Sala',
      image: 'https://i/1.jpg',
      description: 'x'.repeat(400),
    })
    const poor = event({ id: 'poor', source: 'b', sources: ['b'], summary: 'Un riassunto' })
    const [m] = dedup([rich, poor])
    expect(m?.id).toBe('rich')
    expect(m?.summary).toBe('Un riassunto')
  })

  it('prefers the natural-case title over SHOUTING', () => {
    const out = dedup([
      event({ id: 'a', title: 'IL SEGRETO DI FRANCESCO' }),
      event({ id: 'b', source: 'b', sources: ['b'], title: 'Il segreto di Francesco' }),
    ])
    expect(out[0]?.title).toBe('Il segreto di Francesco')
  })

  it('two showings of one show on the same day stay apart (17:00 and 21:00, E3)', () => {
    const out = dedup([
      event({ id: 'early', start: '2026-10-20T17:00:00+02:00' }),
      event({ id: 'late', start: '2026-10-20T21:00:00+02:00' }),
      event({ id: 'late-b', source: 'b', sources: ['b'], start: '2026-10-20T21:00:00+02:00' }),
    ])
    expect(out.map((e) => e.start).sort()).toEqual(['2026-10-20T17:00:00+02:00', '2026-10-20T21:00:00+02:00'])
    // The 21:00 showing listed by two sources is still one event.
    expect(out.find((e) => e.start.includes('T21'))?.sources).toEqual(['a', 'b'])
  })

  it('the same instant written with a different offset is the same showing', () => {
    expect(
      dedup([
        event({ id: 'a', start: '2026-10-20T21:00:00+02:00' }),
        event({ id: 'b', source: 'b', sources: ['b'], start: '2026-10-20T19:00:00Z' }),
      ]),
    ).toHaveLength(1)
  })

  it('an all-day record folds into the one timed showing of that day, not into one of two', () => {
    const allDay = event({ id: 'd', source: 'b', sources: ['b'], allDay: true, start: '2026-10-20T00:00:00+02:00' })
    const one = dedup([event({ id: 't', start: '2026-10-20T21:00:00+02:00' }), allDay])
    expect(one).toHaveLength(1)
    expect(one[0]).toMatchObject({ id: 't', allDay: false, sources: ['a', 'b'] })
    const two = dedup([
      event({ id: 't1', start: '2026-10-20T17:00:00+02:00' }),
      event({ id: 't2', start: '2026-10-20T21:00:00+02:00' }),
      allDay,
    ])
    expect(two).toHaveLength(3)
  })

  it('different day or different city is a different event', () => {
    expect(dedup([event({ id: 'a' }), event({ id: 'b', start: '2026-10-21T20:30:00+02:00' })])).toHaveLength(2)
    expect(dedup([event({ id: 'a' }), event({ id: 'b', city: 'Rovereto' })])).toHaveLength(2)
  })

  it('a duplicate that knows the category replaces other', () => {
    const [m] = dedup([
      event({ id: 'a', category: 'other', tags: ['other'] }),
      event({ id: 'b', source: 'b', sources: ['b'], category: 'theatre', tags: ['theatre'], venue: 'Teatro' }),
    ])
    expect(m?.category).toBe('theatre')
    expect(m?.tags).not.toContain('other')
  })

  it('kids on either side wins and creative is dropped', () => {
    const [m] = dedup([
      event({ id: 'a', category: 'theatre', tags: ['theatre', 'creative'] }),
      event({ id: 'b', source: 'b', sources: ['b'], category: 'theatre', tags: ['theatre', 'kids'] }),
    ])
    expect(m?.tags).toContain('kids')
    expect(m?.tags).not.toContain('creative')
  })

  describe('subtitled titles at the same instant (Il segreto di Francesco)', () => {
    const short = event({ id: 'a', title: 'Il segreto di Francesco', source: 'cultura', sources: ['cultura'] })
    const long = event({
      id: 'b',
      title: 'Il segreto di Francesco. Lo spirito del Santo di Assisi, oggi',
      source: 'rovereto',
      sources: ['rovereto'],
      venue: 'Teatro',
    })

    it('folds a longer title into its 3-word prefix from another source', () => {
      const out = dedup([short, long])
      expect(out).toHaveLength(1)
      expect(out[0]?.sources).toEqual(['cultura', 'rovereto'])
    })

    it('does not fold within one source', () => {
      const same = { ...long, source: 'cultura', sources: ['cultura'] }
      expect(dedup([short, same])).toHaveLength(2)
    })

    it('does not fold at different times or for all-day events', () => {
      expect(dedup([short, { ...long, start: '2026-10-20T21:30:00+02:00' }])).toHaveLength(2)
      expect(
        dedup([
          { ...short, allDay: true },
          { ...long, allDay: true },
        ]),
      ).toHaveLength(2)
    })
  })

  describe('same title core, same day and city (Pietre di pane)', () => {
    const mart = event({
      id: 'm',
      title: 'Pietre di pane. Memorie di geografie fragili',
      source: 'mart',
      sources: ['mart'],
      allDay: true,
      start: '2026-10-19T00:00:00+02:00',
      end: '2026-11-15T00:00:00+01:00',
    })
    const comune = event({
      id: 'c',
      title: 'Pietre di pane - Memorie di Geografie fragili - Installazione site specific',
      source: 'comune-trento',
      sources: ['comune-trento'],
      allDay: true,
      start: '2026-10-19T00:00:00+02:00',
      end: '2026-11-01T00:00:00+01:00',
      venue: 'Palazzo',
    })

    it('merges two all-day records whose subtitles agree', () => {
      const out = dedup([mart, comune])
      expect(out).toHaveLength(1)
      expect(out[0]?.sources).toEqual(['comune-trento', 'mart'])
    })

    it('merges a timed record with an all-day one of the same day', () => {
      const timed = { ...comune, allDay: false, start: '2026-10-19T18:00:00+02:00' }
      expect(dedup([mart, timed])).toHaveLength(1)
    })

    it('does not merge across days or cities', () => {
      expect(dedup([mart, { ...comune, start: '2026-10-20T00:00:00+02:00' }])).toHaveLength(2)
      expect(dedup([mart, { ...comune, city: 'Rovereto' }])).toHaveLength(2)
    })

    it('does not merge contradicting subtitles, one source, short cores or different times', () => {
      expect(dedup([mart, { ...comune, title: 'Pietre di pane - Laboratorio per bambini' }])).toHaveLength(2)
      expect(dedup([mart, { ...comune, source: 'mart', sources: ['mart'] }])).toHaveLength(2)
      const a = event({ id: 'a', title: 'Festa. Musica dal vivo', source: 'x', sources: ['x'] })
      const b = event({ id: 'b', title: 'Festa - Danza e canti', source: 'y', sources: ['y'] })
      expect(dedup([a, b])).toHaveLength(2)
      const t1 = event({ id: 't1', title: 'Il flauto magico - Opera', source: 'x', sources: ['x'] })
      const t2 = event({
        id: 't2',
        title: 'Il flauto magico: Opera',
        source: 'y',
        sources: ['y'],
        start: '2026-10-20T17:00:00+02:00',
      })
      expect(dedup([t1, t2])).toHaveLength(2)
    })

    it('leaves the record alone when two showings could be the partner', () => {
      const t1 = { ...comune, id: 't1', allDay: false, start: '2026-10-19T17:00:00+02:00' }
      const t2 = { ...comune, id: 't2', allDay: false, start: '2026-10-19T21:00:00+02:00', source: 'z', sources: ['z'] }
      expect(dedup([mart, t1, t2])).toHaveLength(3)
    })
  })
})

describe('dedup: one title bare, the other with something around it', () => {
  const bare = event({ id: 'z', title: 'Asteroide', venue: 'Teatro Zandonai', source: 'z', sources: ['z'] })
  const season = event({
    id: 'r',
    title: 'Stagione danza 2026-2027 | Asteroide',
    venue: 'Teatro comunale Riccardo Zandonai',
    source: 'r',
    sources: ['r'],
  })

  it('merges them at the same instant and venue, under the bare title', () => {
    const out = dedup([season, bare])
    expect(out.map((e) => [e.title, e.sources])).toEqual([['Asteroide', ['r', 'z']]])
  })

  it('keeps them apart at another venue, at another time or with another title', () => {
    expect(dedup([bare, { ...season, venue: 'Teatro Sociale' }])).toHaveLength(2)
    expect(dedup([bare, { ...season, start: '2026-10-20T17:00:00+02:00' }])).toHaveLength(2)
    expect(dedup([bare, { ...season, title: 'Stagione danza 2026-2027 | Asteroidi' }])).toHaveLength(2)
  })

  it('folds a theatre run into its first night, which keeps its time, only when no night is lost', () => {
    const night = { ...season, title: 'Antigone di Alan Lucien Øyen', category: 'theatre' as const }
    const run = {
      ...bare,
      title: 'Antigone',
      category: 'theatre' as const,
      allDay: true,
      start: '2026-10-20T00:00:00+02:00',
      end: '2026-10-22T00:00:00+02:00',
      image: 'https://example.org/a.jpg',
      description: 'x'.repeat(600),
    }
    const on = (day: number) => ({ ...night, id: `r${day}`, start: `2026-10-${day}T20:30:00+02:00` })
    const out = dedup([run, night, on(21), on(22)])
    expect(out.map((e) => [e.start, e.allDay])).toEqual([20, 21, 22].map((d) => [on(d).start, false]))
    expect(out[0]?.title).toBe('Antigone')
    expect(dedup([{ ...run, end: null }, night])).toHaveLength(1)
    // The 22nd has no showing of its own: the run stays.
    expect(dedup([run, night, on(21)])).toHaveLength(3)
    expect(dedup([{ ...run, end: null, category: 'exhibitions' }, night])).toHaveLength(2)
  })
})

describe('sortEvents', () => {
  it('by start, then title (Italian collation), then id', () => {
    const out = sortEvents([
      event({ id: '3', title: 'B', start: '2026-10-21T20:00:00+02:00' }),
      event({ id: '2', title: 'Zeta', start: '2026-10-20T20:00:00+02:00' }),
      event({ id: '1', title: 'Alfa', start: '2026-10-20T20:00:00+02:00' }),
      event({ id: '0', title: 'Alfa', start: '2026-10-20T20:00:00+02:00' }),
    ])
    expect(out.map((e) => e.id)).toEqual(['0', '1', '2', '3'])
  })
})

describe('withPlace (events carried over from an old events.json)', () => {
  it('fills area and ring from the adapter, keeps existing ones', () => {
    const old = { ...event({ city: 'Nowhere' }) } as Partial<Event>
    delete old.area
    delete old.ring
    const [a] = withPlace(adapter({ area: 'veneto' }), [old as Event])
    expect(a).toMatchObject({ area: 'veneto', ring: 'home' })
    const [b] = withPlace(adapter({ area: 'veneto' }), [event({ area: 'lombardia', ring: 'spot' })])
    expect(b).toMatchObject({ area: 'lombardia', ring: 'spot' })
  })

  it('re-filters a near source by interests and every event by drop rules', () => {
    const drops: DropCounts = new Map()
    const out = withPlace(
      adapter({ ring: 'near' }),
      [
        event({ id: 'keep', tags: ['festivals'], category: 'festivals' }),
        event({ id: 'no-interest', tags: ['talks'], category: 'talks' }),
        event({ id: 'civic', title: 'Convocazione consiglio comunale', tags: ['festivals'], category: 'festivals' }),
      ],
      drops,
    )
    expect(out.map((e) => e.id)).toEqual(['keep'])
    expect(drops.get('civic-notice')).toBe(1)
  })
})

describe('stampFirstSeen', () => {
  const T1 = '2026-10-09T04:00:00Z'
  const T0 = '2026-10-01T04:00:00Z'
  it('stamps ids the previous file did not have', () => {
    const out = stampFirstSeen([event({ id: 'new' })], [event({ id: 'old' })], T1)
    expect(out[0]?.firstSeen).toBe(T1)
  })
  it('carries over the earlier firstSeen', () => {
    const out = stampFirstSeen([event({ id: 'a' })], [event({ id: 'a', firstSeen: T0 })], T1)
    expect(out[0]?.firstSeen).toBe(T0)
  })
  it('leaves events of a file that predates the field unstamped', () => {
    const out = stampFirstSeen([event({ id: 'a' })], [event({ id: 'a' })], T1)
    expect(out[0]?.firstSeen).toBeUndefined()
  })
})

describe('midnight means all-day', () => {
  const d = (day: number, time: string) => `2026-10-${day}T${time}:00+02:00`
  it.each([
    ['no end', d(20, '00:00'), null, true, d(20, '00:00')],
    ['to the last minute', d(20, '00:00'), d(20, '23:59'), true, d(20, '00:00')],
    ['to the next midnight: that one day', d(20, '00:00'), d(21, '00:00'), true, d(20, '00:00')],
    ['to a later midnight: the last day', d(20, '00:00'), d(23, '00:00'), true, d(23, '00:00')],
    ['a real night: it ends at 3', d(20, '00:00'), d(20, '03:00'), false, d(20, '03:00')],
    ['ends at midnight only', d(20, '21:00'), d(21, '00:00'), false, d(21, '00:00')],
  ])('%s', (_name, start, end, allDay, last) => {
    expect(midnightAllDay({ start, end, allDay: false })).toEqual({ start, end: last, allDay })
  })
})

describe('cancelled events', () => {
  it.each([
    ['ANNULLATO - Concerto di prova', '', true],
    ['Concerto di prova (annullato)', '', true],
    ['Concerto di prova – evento annullato', '', true],
    ['Concerto ANNULLATO di prova', '', true],
    ['Konzert: abgesagt', '', true],
    ['Concerto di prova', 'Evento annullato', true],
    ['Concerto di prova', "L'evento è stato annullato.", true],
    ['Il matrimonio annullato', '', false],
    ['IL MATRIMONIO ANNULLATO', '', false],
    ['Concerto di prova', 'Evento annullato in caso di pioggia', false],
    ['Concerto di prova', 'In caso di pioggia il concerto è annullato', false],
  ])('%s / %s: %s', (title, text, yes) => expect(saysCancelled(title, text)).toBe(yes))

  it('stay in the file with the flag, and pass it on to the copy of another source', () => {
    const [off] = toEvents(adapter(), [raw({ title: 'Serata giochi da tavolo - ANNULLATO' })], NOW, FETCHED)
    expect(off?.cancelled).toBe(true)
    const [other] = toEvents(adapter({ id: 'b' }), [raw()], NOW, FETCHED)
    const out = dedup([off, other].filter((e) => e !== undefined))
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ cancelled: true, sources: ['b', 'src'] })
  })
})
