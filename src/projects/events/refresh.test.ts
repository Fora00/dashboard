import { afterEach, beforeEach, expect, it, vi } from 'vitest'
// fakeDb first: it installs fake-indexeddb before Dexie loads.
import { db, resetDb } from '../../test/fakeDb'
import type { EventsFile } from './types'

const file = (generatedAt: string): EventsFile => ({
  schemaVersion: 1,
  generatedAt,
  sources: [],
  events: [
    {
      id: 'a',
      title: 'A',
      start: '2099-10-10T20:30:00+02:00',
      end: null,
      allDay: false,
      ongoing: false,
      venue: null,
      city: 'Trento',
      url: 'https://example.org',
      source: 's',
      sources: ['s'],
      category: 'other',
      tags: [],
      description: '',
      summary: '',
      image: null,
      occurrences: 1,
      fetchedAt: generatedAt,
    },
  ],
})

beforeEach(async () => {
  vi.resetModules()
  await resetDb()
})
afterEach(() => vi.unstubAllGlobals())

it('asks with the ETag of the copy it has; a 304 leaves that copy alone, also when several ask at once', async () => {
  await db.eventsCache.put({ id: 'latest', file: file('2026-10-01T04:00:00Z'), fetchedAt: 5, etag: '"v1"' })
  const fetch = vi.fn(async () => new Response(null, { status: 304 }))
  vi.stubGlobal('fetch', fetch)
  const { refreshEvents } = await import('./refresh')
  const both = await Promise.all([refreshEvents(), refreshEvents()])
  expect(both.map((r) => r.state)).toEqual(['ok', 'ok'])
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith(expect.any(String), {
    cache: 'no-store',
    headers: { 'If-None-Match': '"v1"' },
  })
  expect((await db.eventsCache.get('latest'))?.fetchedAt).toBe(5)
})

it('a new file replaces the copy with its ETag; a failed request does not', async () => {
  await db.eventsCache.put({ id: 'latest', file: file('2026-10-01T04:00:00Z'), fetchedAt: 5 })
  vi.stubGlobal('fetch', async () => new Response('down', { status: 503 }))
  const { refreshEvents } = await import('./refresh')
  expect((await refreshEvents()).changed).toBe(false)
  const body = JSON.stringify(file('2026-10-02T04:00:00Z'))
  vi.stubGlobal('fetch', async () => new Response(body, { headers: { etag: '"v2"' } }))
  expect((await refreshEvents()).changed).toBe(true)
  expect(await db.eventsCache.get('latest')).toMatchObject({
    etag: '"v2"',
    file: { generatedAt: '2026-10-02T04:00:00Z' },
  })
})
