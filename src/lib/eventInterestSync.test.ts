// The taps on an event (★, «Ci vado», 👎, Nascondi) over marks and signals:
// the merge of old and new rows, the dates taken together, the 👎 -> hides link
// by one stamp, Undo; then no pruning with the events and the realtime guard
// that keeps an update without the jsonb from wiping the snapshot.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// fakeDb first: it installs fake-indexeddb before Dexie loads.
import { db, resetDb } from '../test/fakeDb'
import { drain, until } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import { interestFeatures } from '../projects/events/interest'
import type { EventItem } from '../projects/events/types'
import type { EventMark } from './db'

const fake = await vi.hoisted(async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return createFakeSupabase() as FakeSupabase
})
vi.mock('./sync', () => ({
  get supabase() {
    return fake.client
  },
  syncEnabled: true,
}))

const {
  adoptMovedMarks,
  clearAllInterest,
  eventInterestTable,
  hideEvents,
  sync,
  toggleDislike,
  toggleGoing,
  toggleHidden,
  toggleSaved,
} = await import('./eventInterestSync')
const { pruneEventMarks, putEventMarks, sync: marksSync } = await import('./eventMarksSync')

const ev = (over: Partial<EventItem> = {}): EventItem => ({
  id: 'abcdef0123456789',
  title: 'Serata giochi',
  start: '2026-10-09T20:30:00+02:00',
  end: null,
  allDay: false,
  ongoing: false,
  venue: 'Ludimus',
  city: 'Trento',
  area: 'trentino',
  ring: 'home',
  url: 'https://example.org/e/1',
  source: 'ludimus',
  sources: ['ludimus'],
  category: 'boardgames',
  tags: ['boardgames'],
  description: 'Giochi da tavolo',
  summary: 'Giochi da tavolo',
  image: null,
  occurrences: 1,
  fetchedAt: '2026-10-01T04:23:00Z',
  ...over,
})
const ID = ev().id

const settle = () =>
  drain(
    async () =>
      `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}|${sync.getStatus().syncing}|${marksSync.getStatus().syncing}`,
  )
const markState = async () => (await db.eventMarks.get(ID))?.state
const signal = async () => (await db.eventInterest.get(ID))?.value

const putFile = (events: EventItem[]) =>
  db.eventsCache.put({
    id: 'latest',
    fetchedAt: 0,
    file: {
      schemaVersion: 1,
      generatedAt: '2026-10-08T04:00:00Z',
      sources: [{ id: 'ludimus', name: 'L', ok: true, count: 40, lastSuccess: null }],
      events,
    },
  })

beforeEach(async () => {
  await resetDb()
  fake.reset()
})
afterEach(settle)

describe('event interest sync', () => {
  it('an event that lives on under a new id takes its hide and its 👎 along, stamps kept', async () => {
    await toggleDislike(ev(), [])
    const before = (await db.eventMarks.get(ID))!
    const moved = ev({ id: 'aaaaaaaaaaaaaaaa' })
    await putFile([moved])
    const now = Date.parse('2026-10-08T10:00:00Z')
    expect(await adoptMovedMarks(now)).toBe(1)
    expect(await adoptMovedMarks(now)).toBe(0)
    await settle()
    expect((await db.eventMarks.toArray()).map((m) => [m.id, m.state, m.updatedAt])).toEqual([
      [moved.id, 'hidden', before.updatedAt],
    ])
    expect((await db.eventInterest.toArray()).map((s) => [s.id, s.value])).toEqual([[moved.id, -1]])
    expect(fake.remote.event_marks?.map((r) => r.id)).toEqual([moved.id])
  })

  // ★ is one button since RV17, but rows made before it, or by a device still on the old version, hold only one half.
  it.each<[string, EventMark['state'] | null, 1 | null, EventMark['state'] | null, 1 | null]>([
    ['nothing yet', null, null, 'saved', 1],
    ['saved only (old ★)', 'saved', null, null, null],
    ['liked only (old 👍)', null, 1, null, null],
    ['both', 'saved', 1, null, null],
    ['going', 'going', null, 'going', 1],
    ['going and liked', 'going', 1, 'going', null],
    ['hidden but liked', 'hidden', 1, 'saved', 1],
  ])('★ on %s; Undo gives back what was there', async (_, mark, value, markAfter, valueAfter) => {
    if (mark) await putEventMarks([ev()], mark, 5)
    if (value) await db.eventInterest.put({ id: ID, value, features: interestFeatures(ev()), updatedAt: 6 })
    const { undo } = await toggleSaved(ev())
    expect([await markState(), await signal()]).toEqual([markAfter ?? undefined, valueAfter ?? undefined])
    await undo()
    expect([await markState(), await signal()]).toEqual([mark ?? undefined, value ?? undefined])
  })

  it('«Ci vado» on a saved event, then off: it is saved again, also when only its mark said so', async () => {
    await putEventMarks([ev()], 'saved', 5)
    await toggleGoing(ev())
    expect(await markState()).toBe('going')
    await toggleGoing(ev())
    expect(await markState()).toBe('saved')
  })

  it('a hand-added event is saved with no signal: adding it was already a pick', async () => {
    await toggleSaved(ev({ source: 'manual' }))
    expect([await markState(), await signal()]).toEqual(['saved', undefined])
  })

  it('a tap acts on the mark kept under an older id, and Undo puts that one back', async () => {
    const old = ev({ id: 'aaaaaaaaaaaaaaaa' })
    await putEventMarks([old], 'saved', 5)
    const { undo } = await toggleGoing(ev(), old.id)
    expect((await db.eventMarks.toArray()).map((m) => [m.id, m.state])).toEqual([[ID, 'going']])
    await undo()
    expect((await db.eventMarks.toArray()).map((m) => [m.id, m.state])).toEqual([[old.id, 'saved']])
  })

  const dates = ['d1', 'd2', 'd3'].map((id, i) => ev({ id, start: `2026-10-${16 + 7 * i}T20:30:00+02:00` }))
  const hiddenIds = async () =>
    (await db.eventMarks.toArray())
      .filter((m) => m.state === 'hidden')
      .map((m) => m.id)
      .sort()

  it('👎 hides every date with one signal; again brings them back, but not one hidden by hand before', async () => {
    await putEventMarks([dates[0]!], 'hidden', 5)
    await putEventMarks([dates[1]!], 'going', 6)
    const { hidden } = await toggleDislike(ev(), dates)
    expect(hidden).toBe(2)
    expect(await hiddenIds()).toEqual([ID, 'd1', 'd3'])
    expect((await db.eventInterest.toArray()).map((s) => [s.id, s.value])).toEqual([[ID, -1]])
    await toggleDislike(ev(), dates)
    expect(await hiddenIds()).toEqual(['d1'])
    expect((await db.eventMarks.get('d2'))?.state).toBe('going')
    expect(await signal()).toBeUndefined()
  })

  it('one Undo takes back a 👎 on all the dates, here and on the server', async () => {
    await toggleSaved(ev())
    await settle()
    const { undo } = await toggleDislike(ev(), dates)
    await settle()
    expect(fake.remote.event_marks).toHaveLength(4)
    await undo()
    await settle()
    expect(fake.remote.event_marks).toEqual([expect.objectContaining({ id: ID, state: 'saved' })])
    expect(fake.remote.event_interest).toEqual([expect.objectContaining({ id: ID, value: 1 })])
  })

  it('Undo of a 👎 -> ★ switch: the 👎 still owns its hides, so leaving it brings the dates back', async () => {
    await toggleDislike(ev(), dates)
    const { undo } = await toggleSaved(ev())
    expect(await hiddenIds()).toEqual([])
    await undo()
    expect(await hiddenIds()).toEqual([ID, 'd1', 'd2', 'd3'])
    await toggleDislike(ev(), dates)
    expect(await hiddenIds()).toEqual([])
  })

  it('Nascondi teaches nothing; Mostra on one date shows the ones hidden with it, not another activity', async () => {
    const other = ev({ id: 'other', title: 'Altro' })
    await hideEvents([ev(), other], dates)
    expect(await db.eventInterest.count()).toBe(0)
    expect(await hiddenIds()).toHaveLength(5)
    await toggleHidden(dates[0]!, [])
    expect(await hiddenIds()).toEqual(['other'])
  })

  it('an id the server would reject is ignored', async () => {
    await toggleDislike(ev({ id: 'bad id/with spaces' }), [])
    expect(await db.eventInterest.count()).toBe(0)
    expect(await db.eventMarks.count()).toBe(0)
  })

  it('signals outlive their events: pruning the marks of past events leaves them', async () => {
    const past = ev({ start: '2026-10-01T20:00:00+02:00' })
    await toggleDislike(past, [])
    await settle()
    // The fixture source has no trouble and no longer lists it: over for good.
    await db.eventsCache.put({
      id: 'latest',
      fetchedAt: 0,
      file: { schemaVersion: 1, generatedAt: '2026-10-10T04:00:00Z', sources: [], events: [] },
    })
    expect(await pruneEventMarks(new Date(2026, 9, 10, 12).getTime())).toBe(1)
    await settle()
    expect(await db.eventMarks.count()).toBe(0)
    expect(await signal()).toBe(-1)
    expect(fake.remote.event_interest).toHaveLength(1)
  })

  it('a realtime update without the features never wipes the local snapshot; stale updates lose', async () => {
    await toggleSaved(ev())
    await settle()
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    const stop = sync.start()
    await settle()
    const local = (await db.eventInterest.get(ID))!
    const row = { ...eventInterestTable.toRow(local), value: -1, updated_at: local.updatedAt + 1000 }
    const { features: _drop, ...noFeatures } = row
    fake.emit('event_interest', { eventType: 'UPDATE', new: noFeatures, old: null })
    fake.emit('event_interest', { eventType: 'UPDATE', new: { ...row, features: 'unchanged_toast' }, old: null })
    fake.emit('event_interest', { eventType: 'UPDATE', new: { ...row, updated_at: local.updatedAt - 1 }, old: null })
    await settle()
    expect(await db.eventInterest.get(ID)).toMatchObject({ value: 1, features: { category: 'boardgames' } })
    fake.emit('event_interest', { eventType: 'UPDATE', new: row, old: null })
    await until(async () => (await signal()) === -1)
    fake.emit('event_interest', { eventType: 'DELETE', new: null, old: { id: ID } })
    await until(async () => (await db.eventInterest.get(ID)) === undefined)
    stop()
    vi.unstubAllGlobals()
  })

  it('reset: every signal is deleted locally and remotely; marks (even the hide of a 👎) stay', async () => {
    await toggleDislike(ev(), [])
    await toggleSaved(ev({ id: 'other1' }))
    await putEventMarks([ev({ id: 'saved1' })], 'saved', 1)
    await settle()
    expect(await clearAllInterest()).toBe(2)
    await settle()
    expect(await db.eventInterest.count()).toBe(0)
    expect(fake.remote.event_interest).toHaveLength(0)
    expect(await markState()).toBe('hidden')
    expect((await db.eventMarks.get('saved1'))?.state).toBe('saved')
    expect(await clearAllInterest()).toBe(0)
  })

  it('reset keeps an event that was saved only through its old 👍', async () => {
    await putFile([ev({ start: '2099-10-09T20:30:00+02:00' })])
    await db.eventInterest.put({ id: ID, value: 1, features: interestFeatures(ev()), updatedAt: 6 })
    await clearAllInterest()
    expect([await markState(), await signal()]).toEqual(['saved', undefined])
  })
})
