// Wrapper cascades: deleting a parent (a habit) queues
// ONE outbox tombstone and removes the children locally only (the server's FK
// cascade removes them remotely). Runs the real wrapper modules on fake-indexeddb.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import * as habit from './habitSync'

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

const settle = () => drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}`)
beforeEach(async () => {
  await resetDb()
  fake.reset()
  vi.unstubAllGlobals()
  vi.stubGlobal('navigator', { onLine: false }) // queue only, deliver on demand
})
afterEach(async () => {
  await settle()
  vi.unstubAllGlobals()
})

describe('removeCascade via the wrappers', () => {
  it('habit deleteHabit: one tombstone, checks removed locally only', async () => {
    const h = await habit.addHabit('read', 'B')
    await habit.toggleCheck(h.id, '2026-09-30')
    await habit.deleteHabit(h)
    await settle()
    expect(await db.habitChecks.count()).toBe(0)
    expect(await db.habits.count()).toBe(0)
    const dels = (await db.outbox.toArray()).filter((e) => e.op === 'delete')
    expect(dels.map((e) => e.table)).toEqual(['habits'])
  })

  it('a cascade leaves the children of another parent alone', async () => {
    const a = await habit.addHabit('a', 'A')
    const b = await habit.addHabit('b', 'B')
    await habit.toggleCheck(a.id, '2026-09-30')
    await habit.toggleCheck(b.id, '2026-09-30')
    await habit.deleteHabit(a)
    await settle()
    expect((await db.habitChecks.toArray()).map((c) => c.habitId)).toEqual([b.id])
  })
})
