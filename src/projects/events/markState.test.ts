import { describe, expect, it } from 'vitest'
import type { EventMark } from '../../lib/db'
import type { EventItem, EventSource } from './types'
import { calledOff, markByEvent, marksToPrune, movedMarks, resolveMarks, type FileState } from './markState'

// Fake data only. "Now" is Wed 9 Dec 2026; marks were made on 1 Dec, the file this morning.
const NOW = Date.parse('2026-12-09T10:00:00+01:00')
const MARKED = Date.parse('2026-12-01T10:00:00+01:00')
const AFTER = '2026-12-05T04:00:00Z'
const BEFORE = '2026-11-20T04:00:00Z'

const ev = (id: string, start: string, o: Partial<EventItem> = {}): EventItem => ({
  id,
  title: 'Serata giochi',
  start,
  end: null,
  allDay: false,
  ongoing: false,
  venue: 'Sala A',
  city: 'Trento',
  url: `https://example.com/${id}`,
  source: 's',
  sources: ['s'],
  category: 'boardgames',
  tags: [],
  description: '',
  summary: '',
  image: null,
  occurrences: 1,
  fetchedAt: '',
  ...o,
})
const on = (day: string, time = '20:30') => `2026-12-${day}T${time}:00+01:00`
const mark = (event: EventItem, state: EventMark['state'] = 'saved'): EventMark => ({
  id: event.id,
  state,
  event,
  updatedAt: MARKED,
})
const src = (o: Partial<EventSource> = {}): EventSource => ({
  id: 's',
  name: 'S',
  ok: true,
  count: 40,
  lastSuccess: null,
  ...o,
})
const file = (o: Partial<FileState> = {}): FileState => ({
  generatedAt: '2026-12-09T04:00:00Z',
  sources: [src()],
  ...o,
})
const weekly = (id: string, o: Partial<EventItem> = {}) =>
  ev(id, on('03', '00:00'), { end: '2027-02-18T00:00:00+01:00', allDay: true, occurrences: 12, ...o })

describe('resolveMarks: a mark whose id is gone', () => {
  const dates = [ev('n1', on('10')), ev('n2', on('17')), ev('n3', on('24'))]
  it.each<[string, EventItem, EventMark['state'], EventItem[], string[]]>([
    ['its own id wins', ev('a', on('20')), 'saved', [ev('a', on('21')), ev('b', on('20'))], ['a']],
    ['same hour, new id', ev('a', on('20')), 'saved', [ev('b', on('20'))], ['b']],
    [
      'accents and case do not count',
      ev('a', on('20'), { title: 'SERATA GIÒCHI' }),
      'saved',
      [ev('b', on('20'))],
      ['b'],
    ],
    ['another city is another event', ev('a', on('20'), { city: 'Arco' }), 'saved', [ev('b', on('20'))], []],
    ['same day, new hour', ev('a', on('20')), 'going', [ev('b', on('20', '21:00'))], ['b']],
    [
      'two showings that day: the same hour',
      ev('a', on('20')),
      'saved',
      [ev('b', on('20')), ev('c', on('20', '17:00'))],
      ['b'],
    ],
    [
      'two showings, neither at that hour',
      ev('a', on('20')),
      'saved',
      [ev('b', on('20', '16:00')), ev('c', on('20', '17:00'))],
      [],
    ],
    [
      'moved: the only one, published after the mark',
      ev('a', on('12')),
      'saved',
      [ev('b', on('20'), { firstSeen: AFTER })],
      ['b'],
    ],
    [
      'the only one was already there: another date',
      ev('a', on('12')),
      'saved',
      [ev('b', on('20'), { firstSeen: BEFORE })],
      [],
    ],
    ['no word on when it was published', ev('a', on('12')), 'saved', [ev('b', on('20'))], []],
    [
      'several other dates',
      ev('a', on('12')),
      'saved',
      [ev('b', on('20'), { firstSeen: AFTER }), ev('c', on('27'), { firstSeen: AFTER })],
      [],
    ],
    [
      'a date that is over never takes the next one',
      ev('a', on('02')),
      'saved',
      [ev('b', on('10'), { firstSeen: AFTER })],
      [],
    ],
    ['one date does not take the whole folded series', ev('a', on('17')), 'hidden', [weekly('f')], []],
    [
      'different categories under one title',
      weekly('f'),
      'hidden',
      [ev('b', on('10')), ev('c', on('17'), { category: 'talks' })],
      [],
    ],
    ['a hidden series unfolded: every date', weekly('f'), 'hidden', dates, ['n1', 'n2', 'n3']],
    ['a saved series unfolded: the next date', weekly('f'), 'saved', dates, ['n1']],
    ['a series folded under another id', weekly('f'), 'going', [weekly('g')], ['g']],
    ['only dates still ahead', weekly('f'), 'saved', [ev('n0', on('03')), ...dates], ['n1']],
    ['a hand-added event is never a match', ev('a', on('20')), 'saved', [ev('b', on('20'), { source: 'manual' })], []],
  ])('%s', (_name, snapshot, state, events, covers) => {
    const [m] = resolveMarks([mark(snapshot, state)], events, file(), NOW)
    expect(m?.covers).toEqual(covers)
    expect(m?.event.id).toBe(covers[0] ?? snapshot.id)
  })

  it("the owner's own mark on a date wins over the series' one", () => {
    const marks = [mark(weekly('f'), 'hidden'), mark(ev('n2', on('17')), 'saved')]
    const map = markByEvent(resolveMarks(marks, dates, file(), NOW))
    expect(['n1', 'n2', 'n3'].map((id) => map.get(id)?.state)).toEqual(['hidden', 'saved', 'hidden'])
  })

  it('two marks that disagree on one event change nothing', () => {
    const marks = [mark(ev('a', on('20')), 'saved'), mark(ev('b', on('20')), 'hidden')]
    const out = resolveMarks(marks, [ev('c', on('20'))], file(), NOW)
    expect(out.map((m) => m.covers)).toEqual([[], []])
  })

  it('only a single event under one new id is moved for good', () => {
    const marks = [mark(ev('a', on('20'), { title: 'X' })), mark(weekly('f'), 'hidden')]
    const out = resolveMarks(marks, [ev('b', on('20'), { title: 'X' }), ...dates], file(), NOW)
    expect(movedMarks(out).map((m) => [m.mark.id, m.event.id])).toEqual([['a', 'b']])
  })
})

describe('called off or no longer listed', () => {
  const gone = ev('a', on('20'))
  it.each<[string, EventMark, EventItem[], FileState | null, 'cancelled' | 'unlisted' | null]>([
    ['cancelled in the file', mark(gone), [{ ...gone, cancelled: true }], file(), 'cancelled'],
    ['left the file', mark(gone), [], file(), 'unlisted'],
    ['going too', mark(gone, 'going'), [], file(), 'unlisted'],
    ['hidden: nobody cares', mark(gone, 'hidden'), [], file(), null],
    ['no file', mark(gone), [], null, null],
    ['the file is older than the mark', mark(gone), [], file({ generatedAt: '2026-11-30T04:00:00Z' }), null],
    ['its source failed', mark(gone), [], file({ sources: [src({ ok: false })] }), null],
    ['its source dropped sharply', mark(gone), [], file({ sources: [src({ drop: { from: 90, since: '' } })] }), null],
    ['its source went from many to 0', mark(gone), [], file({ sources: [src({ count: 0, lastNonZero: 30 })] }), null],
    ['its source is no longer crawled', mark(gone), [], file({ sources: [] }), null],
    ['that day is now part of a folded series', mark(gone), [weekly('f')], file(), null],
    ['only other dates are left', mark(gone), [ev('b', on('27'), { firstSeen: BEFORE })], file(), 'unlisted'],
    ['already over', mark(ev('a', on('02'))), [], file(), null],
    ['over earlier today', mark(ev('a', on('09', '08:00'), { end: on('09', '09:00') })), [], file(), null],
    ['hand-added', mark({ ...gone, source: 'manual', sources: ['manual'] }), [], file(), null],
  ])('%s', (_name, m, events, f, told) => {
    const off = calledOff(resolveMarks([m], events, f, NOW), NOW)
    expect(off.map(({ event }) => (event.cancelled ? 'cancelled' : event.unlisted ? 'unlisted' : '?'))).toEqual(
      told ? [told] : [],
    )
  })
})

describe('marksToPrune', () => {
  const past = ev('a', on('02'))
  const manual = (day: string) => ev('m', day, { source: 'manual', sources: ['manual'] })
  it.each<[string, EventMark, EventItem[], FileState | null, boolean]>([
    ['over, and the newer file does not have it', mark(past, 'hidden'), [], file(), true],
    ['going is the history', mark(past, 'going'), [], file(), false],
    ['still ahead', mark(ev('a', on('20'))), [], file(), false],
    ['moved, same id: live dates count', mark(past), [ev('a', on('20'))], file(), false],
    [
      'a series whose end moved on',
      mark(weekly('f', { end: on('03', '00:00') }), 'hidden'),
      [weekly('f')],
      file(),
      false,
    ],
    [
      'a hidden series, now single dates',
      mark(weekly('f', { end: on('03', '00:00') }), 'hidden'),
      [ev('b', on('10'))],
      file(),
      false,
    ],
    ['over on the live dates too', mark(ev('a', on('20'))), [ev('a', on('05'))], file(), true],
    ['no file', mark(past), [], null, false],
    ['a file from before its last day', mark(past), [], file({ generatedAt: '2026-12-02T04:00:00Z' }), false],
    ['a file without a date', mark(past), [], file({ generatedAt: '' }), false],
    ['its source failed', mark(past), [], file({ sources: [src({ ok: false })] }), false],
    ['its source shrank', mark(past), [], file({ sources: [src({ drop: { from: 90, since: '' } })] }), false],
    ['its source is no longer crawled', mark(past), [], file({ sources: [] }), true],
    [
      'perhaps moved: published before the old date',
      mark(past),
      [ev('b', on('20'), { firstSeen: '2026-12-02T04:00:00Z' })],
      file(),
      false,
    ],
    ['another date, published later', mark(past), [ev('b', on('20'), { firstSeen: AFTER })], file(), true],
    ['hand-added, its row not here yet', mark(manual(on('02'))), [], null, false],
    ['hand-added, long over', mark(manual('2026-11-20T20:00:00+01:00')), [], null, true],
  ])('%s', (_name, m, events, f, pruned) => {
    const out = marksToPrune(resolveMarks([m], events, f, NOW), events, f, NOW)
    expect(out.map((x) => x.id)).toEqual(pruned ? [m.id] : [])
  })
})

describe('resolveMarks with the likes: ★ was 👍 and ★ before RV17', () => {
  it.each<[string, EventMark['state'] | null, 1 | -1, string, [string, string][]]>([
    ['liked, never saved', null, 1, '20', [['a', 'saved']]],
    ['«Ci vado» stays as it is', 'going', 1, '20', [['a', 'going']]],
    ['hidden stays hidden', 'hidden', 1, '20', [['a', 'hidden']]],
    ['👎 is not a like', null, -1, '20', []],
    ['over: not brought back', null, 1, '05', []],
  ])('%s', (_, state, value, day, want) => {
    const e = ev('a', on(day))
    const out = resolveMarks(state ? [mark(e, state)] : [], [e], file(), NOW, [{ id: 'a', value, updatedAt: MARKED }])
    expect(out.map((m) => [m.mark.id, m.mark.state])).toEqual(want)
  })
})
