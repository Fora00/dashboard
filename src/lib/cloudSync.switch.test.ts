// SY1 sync switch, engine side (src/lib/cloudSync.ts + SyncGate): off = no
// push, no pull, no realtime, outbox untouched; off -> on = a union pull that
// pushes local-only / newer rows and deletes nothing (only where the gate says
// the cloud copy may be gone); a gate that cannot answer is closed but not
// remembered as "was off".
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import { createCloudSync, setSyncGate, type CloudSync, type SyncGate } from './cloudSync'
import {
  item,
  itemsTable,
  TEST_PROJECT,
  TEST_REMOTE,
  testItems,
  type TestItem,
  type TestItemRow,
} from '../test/syncModel'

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

const row = (t: TestItem) => itemsTable.toRow(t)
const serverRows = () => (fake.remote.test_items ?? []) as unknown as TestItemRow[]
const byId = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id))

// A scriptable gate.
let on = false
let broken = false
let union = true
const gateListeners = new Set<() => void>()
const gate: SyncGate = {
  isOn: async () => {
    if (broken) throw new Error('unknown')
    return on
  },
  subscribe(l) {
    gateListeners.add(l)
    return () => gateListeners.delete(l)
  },
  resumeAsUnion: () => union,
}
const flip = (v: boolean) => {
  on = v
  for (const l of gateListeners) l()
}

let eng: CloudSync
const settle = () =>
  drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}|${eng.getStatus().syncing}`)

beforeEach(async () => {
  await resetDb()
  fake.reset()
  on = false
  broken = false
  union = true
  gateListeners.clear()
  setSyncGate(gate)
  eng = createCloudSync({ projectId: TEST_PROJECT, tables: [itemsTable] })
})
afterEach(async () => {
  await settle()
  setSyncGate(null)
  vi.unstubAllGlobals()
})

describe('switched off', () => {
  it('no push, no pull: the outbox waits untouched and the status says local only', async () => {
    fake.remote.test_items = [row(item('server'))]
    await eng.upsert(TEST_REMOTE, item('mine'))
    await settle()
    await eng.syncNow()
    await settle()
    expect(fake.calls).toHaveLength(0)
    const outbox = await db.outbox.toArray()
    expect(outbox).toHaveLength(1)
    expect(outbox[0]).toMatchObject({ rowId: 'mine', op: 'upsert' })
    expect(outbox[0]!.dead ?? 0).toBe(0)
    expect(outbox[0]!.tries ?? 0).toBe(0)
    expect(eng.getStatus()).toMatchObject({ localOnly: true, pending: 1, dead: 0 })
    expect(await testItems().get('server')).toBeUndefined()
  })

  it('no realtime channel while off; turning on opens it and syncs', async () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    await eng.upsert(TEST_REMOTE, item('mine'))
    const stop = eng.start()
    await settle()
    expect(fake.channels).toEqual([])
    expect(fake.calls).toHaveLength(0)

    flip(true)
    await settle()
    expect(fake.channels).toEqual(['test:test_items'])
    expect(serverRows().map((r) => r.id)).toEqual(['mine'])
    expect(eng.getStatus().localOnly).toBe(false)
    stop()
  })

  it('a realtime event arriving after the switch went off is ignored', async () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    on = true
    await testItems().put(item('r', 'local', 10))
    fake.remote.test_items = [row(item('r', 'local', 10))]
    const stop = eng.start()
    await settle()
    on = false // turned off on another device; the channel has not closed yet
    fake.emit(TEST_REMOTE, { eventType: 'DELETE', new: null, old: { id: 'r' } })
    fake.emit(TEST_REMOTE, { eventType: 'UPDATE', new: row(item('r', 'theirs', 99)), old: null })
    await drain(async () => JSON.stringify(await testItems().toArray()))
    expect(await testItems().get('r')).toMatchObject({ text: 'local' })
    stop()
  })
})

describe('off -> on', () => {
  async function scenario() {
    // Server: a (older than ours), c (only there). Local: a (newer), b (only
    // here, already synced once: no outbox entry, e.g. a deleted cloud copy).
    fake.remote.test_items = [row(item('a', 'server-a', 5)), row(item('c', 'server-c', 5))]
    await testItems().bulkPut([item('a', 'local-a', 9), item('b', 'local-b', 3)])
    await eng.syncNow() // off: seen off, nothing sent
    await settle()
    expect(fake.calls).toHaveLength(0)
    on = true
    await eng.syncNow()
    await settle()
  }

  it('the first pull is a union: local-only and newer rows are pushed, nothing is deleted', async () => {
    await scenario()
    expect(byId(await testItems().toArray()).map((t) => `${t.id}:${t.text}`)).toEqual([
      'a:local-a',
      'b:local-b',
      'c:server-c',
    ])
    expect(byId(serverRows()).map((r) => `${r.id}:${r.text}`)).toEqual(['a:local-a', 'b:local-b', 'c:server-c'])
    expect(fake.calls.filter((c) => c.op === 'delete')).toHaveLength(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('only the first pull after off is a union; later pulls are the source of truth again', async () => {
    await scenario()
    fake.remote.test_items = serverRows().filter((r) => r.id !== 'b') // deleted on another device
    await eng.syncNow()
    await settle()
    expect(await testItems().get('b')).toBeUndefined()
  })

  it('a project whose cloud copy cannot be deleted (shared) resumes with a normal pull', async () => {
    union = false
    await scenario()
    expect(byId(await testItems().toArray()).map((t) => `${t.id}:${t.text}`)).toEqual(['a:server-a', 'c:server-c'])
    expect(fake.calls.filter((c) => c.op === 'upsert')).toHaveLength(0)
  })

  it('expectUnion() forces the union even if the engine never saw the switch off', async () => {
    union = false
    on = true
    fake.remote.test_items = []
    await testItems().put(item('kept'))
    eng.expectUnion()
    await eng.syncNow()
    await settle()
    expect(await testItems().get('kept')).toBeDefined()
    expect(serverRows().map((r) => r.id)).toEqual(['kept'])
  })
})

describe('gate cannot answer', () => {
  it('fails closed (nothing sent) without being remembered as "was off"', async () => {
    broken = true
    fake.remote.test_items = []
    await testItems().put(item('synced-before'))
    await eng.upsert(TEST_REMOTE, item('queued'))
    await eng.syncNow()
    await settle()
    expect(fake.calls).toHaveLength(0)
    expect(eng.getStatus().localOnly).toBe(false)
    expect(await db.outbox.count()).toBe(1)

    // Answer comes back "on": a normal pull (the server is the truth), queued rows pushed.
    broken = false
    on = true
    await eng.syncNow()
    await settle()
    expect(serverRows().map((r) => r.id)).toEqual(['queued'])
    expect(await testItems().get('synced-before')).toBeUndefined()
  })

  it('alwaysOn engines never ask the gate', async () => {
    broken = true
    const always = createCloudSync({ projectId: 'project-prefs', tables: [itemsTable], alwaysOn: true })
    await always.upsert(TEST_REMOTE, item('x'))
    await drain(async () => `${fake.calls.length}|${await db.outbox.count()}`)
    expect(serverRows().map((r) => r.id)).toEqual(['x'])
  })
})
