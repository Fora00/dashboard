import { describe, expect, it } from 'vitest'
import type { EventMark } from '../../lib/db'
import type { EventItem } from './types'
import type { MarkedEvent } from './markState'
import { MAX_SAVED_EVENTS, goingOn, plannedBetween } from './planned'

// Fake data only. The period is the week Mon 19 – Sun 25 October 2026.
const FROM = '2026-10-19'
const TO = '2026-10-25'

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
const at = (day: number, time = '20:30') => `2026-10-${day}T${time}:00+0${day >= 25 ? 1 : 2}:00`
const marked = (event: EventItem, state: EventMark['state'] = 'saved', snapshot = event): MarkedEvent => ({
  mark: { id: snapshot.id, state, event: snapshot, updatedAt: Date.parse('2026-10-12T10:00:00Z') },
  event,
  covers: [event.id],
})
const folded = (dates: string[] | undefined, o: Partial<EventItem> = {}) =>
  ev('f', at(1 + 11, '00:00'), {
    end: '2026-12-28T00:00:00+01:00',
    allDay: true,
    occurrences: 12,
    ...(dates ? { dates } : {}),
    ...o,
  })
const run = (from: number, to: number) => ({ start: at(from, '00:00'), end: at(to, '00:00'), allDay: true })

describe('plannedBetween', () => {
  it.each<[string, MarkedEvent, string | null]>([
    ['saved', marked(ev('a', at(20))), at(20)],
    ['"Ci vado"', marked(ev('a', at(20)), 'going'), at(20)],
    ['hidden', marked(ev('a', at(20)), 'hidden'), null],
    ['the Sunday before', marked(ev('a', at(18))), null],
    ['the last Sunday', marked(ev('a', at(25))), at(25)],
    ['the Monday after', marked(ev('a', at(26))), null],
    ['a run over the whole week', marked(ev('a', '', run(15, 30))), at(15, '00:00')],
    ['a run that ends on Monday', marked(ev('a', '', run(14, 19))), at(14, '00:00')],
    ['moved: the live day, not the one it was saved with', marked(ev('a', at(22)), 'saved', ev('a', at(12))), at(22)],
    ['a series: its real date of the week', marked(folded([at(15), at(22), at(29)])), at(22)],
    ['a series with no date that week', marked(folded([at(15), at(29)])), null],
    [
      '"Ci vado" on a play with many dates: the one tapped',
      marked(folded([at(13), at(22)], { category: 'theatre' }), 'going'),
      null,
    ],
    ['a saved play: any of its dates', marked(folded([at(13), at(22)], { category: 'theatre' })), at(22)],
  ])('%s', (_name, m, when) => {
    expect(plannedBetween([m], FROM, TO).map((p) => p.at)).toEqual(when ? [when] : [])
  })

  it('orders by time and says what was called off', () => {
    const list = [
      marked(ev('late', at(24), { cancelled: true }), 'going'),
      marked(ev('early', at(20), { unlisted: true })),
      marked(ev('mid', at(21))),
    ]
    expect(plannedBetween(list, FROM, TO).map((p) => [p.event.id, p.notice])).toEqual([
      ['early', 'unlisted'],
      ['mid', null],
      ['late', 'cancelled'],
    ])
  })

  it('cuts saved events at the cap, never "Ci vado"', () => {
    const many = Array.from({ length: MAX_SAVED_EVENTS + 5 }, (_, i) => marked(ev(`e${i}`, at(20))))
    const out = plannedBetween([...many, marked(ev('z', at(24)), 'going')], FROM, TO)
    expect(out).toHaveLength(MAX_SAVED_EVENTS)
    expect(out.at(-1)?.event.id).toBe('z')
  })
})

describe('goingOn', () => {
  it.each<[string, MarkedEvent, boolean]>([
    ['that evening', marked(ev('a', at(22)), 'going'), true],
    ['only saved', marked(ev('a', at(22))), false],
    ['a festival over three days', marked(ev('a', '', run(21, 23)), 'going'), true],
    ['an exhibition that runs for weeks', marked(ev('a', '', run(1 + 11, 30)), 'going'), false],
    ['a series on one of its dates', marked(folded([at(15), at(22)]), 'going'), true],
    ['a series on another day', marked(folded([at(15), at(21)]), 'going'), false],
    ['a series whose dates are not known: no guess', marked(folded(undefined), 'going'), false],
  ])('%s', (_name, m, shown) => {
    expect(goingOn([m], '2026-10-22')).toHaveLength(shown ? 1 : 0)
  })
})
