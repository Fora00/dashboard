import { describe, expect, it } from 'vitest'
import type { LifePlan } from '../../../lib/db'
import type { EventItem, PlannedEvent } from '../../events/types'
import { buildExportMarkdown } from './export.ts'

// Fake data only (this repo is public). Which events get here is tested in events/planned.test.ts.
const plan: LifePlan = {
  version: 1,
  week: '2026-10-12', // a Monday; the planned week is 2026-10-19..25
  focus: [],
  rules: [],
  tasks: [],
  trackers: [],
  sundayCheck: [],
  checkins: [],
}

const planned = (id: string, at: string, o: Partial<PlannedEvent> = {}, e: Partial<EventItem> = {}): PlannedEvent => ({
  event: {
    id,
    title: `Event ${id}`,
    start: at,
    end: null,
    allDay: false,
    ongoing: false,
    venue: 'Venue A',
    city: 'Town A',
    url: '',
    source: 's',
    sources: ['s'],
    category: 'other',
    tags: [],
    description: 'long text that must not appear',
    summary: '',
    image: null,
    occurrences: 1,
    fetchedAt: '',
    ...e,
  },
  state: 'saved',
  at,
  timed: true,
  notice: null,
  ...o,
})

describe('export with the events of next week', () => {
  it('is unchanged without events or favourites', () => {
    const base = buildExportMarkdown(plan, [], '2026-10-16')
    expect(base).not.toContain('Saved events')
    expect(base).not.toContain('savedEvents')
    expect(buildExportMarkdown(plan, [], '2026-10-16', [], { events: [], favouriteCategories: [] })).toBe(base)
  })

  it('adds a section and a JSON array: going, called off, and the date of a series', () => {
    const md = buildExportMarkdown(plan, [], '2026-10-16', [], {
      events: [
        planned('d', '2026-10-21T00:00:00+02:00', { timed: false }, { venue: null }),
        planned('g', '2026-10-22T20:30:00+02:00', { state: 'going' }, { start: '2026-10-01T00:00:00+02:00' }),
        planned('t', '2026-10-24T21:00:00+02:00', { state: 'going', notice: 'cancelled' }, { title: 'Show\nA' }),
      ],
      favouriteCategories: ['Music'],
    })
    expect(md).toContain(
      [
        '## Saved events next week\n',
        '- Wed 2026-10-21 · Event d — Town A',
        '- Thu 2026-10-22 20:30 · Event g — Venue A, Town A [going]',
        '- Sat 2026-10-24 21:00 · Show / A — Venue A, Town A [going] [CANCELLED]',
        'Favourite categories: ',
      ].join('\n'),
    )
    expect(md).toContain('"savedEvents"')
    expect(md).not.toContain('long text that must not appear')
  })
})
