// Backup restore against the sync engine (fake Supabase, signed in): restored
// rows are queued, so the next pull (remote = source of truth) keeps them
// instead of deleting what the server has never seen. A row the server
// refuses (a guest restoring data she cannot write) is dead-lettered and kept.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// fakeDb first: it installs fake-indexeddb before Dexie loads.
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import type { LinkItem } from './db'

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

const { restoreBackup } = await import('./backup')
const { sync: links } = await import('./linksSync')

const settle = () =>
  drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}|${links.getStatus().syncing}`)
const link = (id: string): LinkItem => ({
  id,
  url: `https://example.org/${id}`,
  title: id,
  notes: '',
  read: 0,
  tags: [],
  createdAt: 1,
  updatedAt: 1,
})
const backup = (rows: unknown[]) => ({
  format: 'dashboard-backup' as const,
  version: 25,
  exportedAt: '',
  tables: { links: rows },
})

beforeEach(async () => {
  await resetDb()
  fake.reset()
})
afterEach(settle)

describe('restore while signed in', () => {
  it('pushes restored rows, and the pull after it keeps them', async () => {
    fake.setNetwork('down')
    await restoreBackup(backup([link('r1'), link('r2')]))
    await settle()
    fake.setNetwork('up')
    await links.syncNow()
    await settle()
    expect((fake.remote.links ?? []).map((r) => r.id).sort()).toEqual(['r1', 'r2'])
    expect((await db.links.toArray()).map((t) => t.id).sort()).toEqual(['r1', 'r2'])
    expect(await db.outbox.count()).toBe(0)
  })
  it('a row put without the outbox would be deleted by that pull (why restore queues)', async () => {
    await db.links.put(link('bare'))
    await links.syncNow()
    await settle()
    expect(await db.links.get('bare')).toBeUndefined()
  })
  it('rows the server refuses (guest, RLS) are dead-lettered and survive the pull', async () => {
    fake.rejectWith(() => ({ code: '42501', message: 'rls', status: 403 }))
    await restoreBackup(backup([link('g1')]))
    await settle()
    await links.syncNow()
    await settle()
    expect(await db.links.get('g1')).toBeDefined()
    expect(links.getStatus().dead).toBe(1)
  })
})
