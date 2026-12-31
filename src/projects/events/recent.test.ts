import { describe, expect, it } from 'vitest'
import { carryPast, endedRecently } from './recent'
import type { EventItem, EventsFile } from './types'

const NOW = Date.parse('2026-10-20T10:00:00Z')
const ev = (id: string, day: string, over: Partial<EventItem> = {}) =>
  ({ id, title: id, start: `${day}T20:30:00+02:00`, end: null, allDay: false, ...over }) as EventItem
const file = (events: EventItem[]) => ({ events }) as EventsFile

describe('the last 14 days', () => {
  it.each([
    ['2026-10-19', true],
    ['2026-10-06', true],
    ['2026-10-05', false],
    ['2026-10-21', false],
  ])('%s: %s', (day, yes) => expect(endedRecently(ev('a', day), NOW)).toBe(yes))

  it('are carried from copy to copy after events.json drops them, never twice and never what is still ahead', () => {
    const old = {
      file: file([ev('dropped', '2026-10-18'), ev('kept', '2026-10-19'), ev('gone', '2026-10-25')]),
      past: [ev('older', '2026-10-08'), ev('expired', '2026-10-01')],
    }
    // The same event may come back under a new id.
    const next = file([{ ...ev('new-id', '2026-10-19'), title: 'kept' }])
    expect(carryPast(old, next, NOW).map((e) => e.id)).toEqual(['older', 'dropped'])
  })
})
