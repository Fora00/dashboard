// Regression suite for the generic sync engine (src/lib/cloudSync.ts): offline
// edits never dead-letter, poison entries do, pull vs concurrent writes,
// retry/discard semantics, malformed rows, LWW realtime, signed-out safety.
// Dexie runs on fake-indexeddb; Supabase is the scriptable fake in src/test.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain, until } from '../test/drain'
import type { FakeSupabase } from '../test/fakeSupabase'
import {
  BATCH_MAX_ROWS,
  BATCH_MAX_URL_IDS,
  createCloudSync,
  planRuns,
  type CloudSync,
  type TableSync,
} from './cloudSync'
import type { EventInterest, OutboxEntry } from './db'
import {
  item,
  itemsTable,
  TEST_PROJECT,
  TEST_REMOTE,
  testItems,
  type TestItem,
  type TestItemRow,
} from '../test/syncModel'
import type { InterestFeatures } from '../projects/events/types'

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

// A second table whose ids collide with the test items' on purpose: in the app,
// event_marks/event_interest share the event id and the learning tables share
// `course:module:item` ids. The outbox shield must be per (table, id).
interface InterestRow {
  id: string
  value: number
  features: unknown
  updated_at: number
}
const interestTable: TableSync<EventInterest, InterestRow> = {
  remote: 'event_interest',
  table: () => db.eventInterest,
  columns: 'id, value, features, updated_at',
  realtime: true,
  updatedAt: (r) => r.updatedAt,
  toRow: (r) => ({ id: r.id, value: r.value, features: r.features, updated_at: r.updatedAt }),
  fromRow: (r) => ({
    id: r.id,
    value: r.value === -1 ? -1 : 1,
    features: r.features as InterestFeatures,
    updatedAt: Number(r.updated_at),
  }),
}
const interest = (id: string, value: 1 | -1 = 1, updatedAt = 1): EventInterest => ({
  id,
  value,
  features: {} as InterestFeatures,
  updatedAt,
})

const row = (t: TestItem) => itemsTable.toRow(t)
const serverRows = () => (fake.remote.test_items ?? []) as unknown as TestItemRow[]
/** Per row (a batched request counts once per row it carries). */
const pushed = () => fake.rowCalls().filter((c) => c.op !== 'select')
/** Per request. */
const requests = () => fake.calls.filter((c) => c.op !== 'select')

let eng: CloudSync
const settle = () =>
  drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}|${eng.getStatus().syncing}`)
const offline = (v: boolean) => vi.stubGlobal('navigator', { onLine: !v })

beforeEach(async () => {
  await resetDb()
  fake.reset()
  vi.unstubAllGlobals()
  eng = createCloudSync({ projectId: TEST_PROJECT, tables: [itemsTable] })
})
afterEach(async () => {
  await settle()
  vi.unstubAllGlobals()
})

describe('offline edits are never dead-lettered', () => {
  it('network down (onLine lies): 10 edits stay pending, then deliver in order', async () => {
    fake.setNetwork('down')
    for (let i = 0; i < 10; i++) {
      await eng.upsert(TEST_REMOTE, item(`t${i}`))
      await settle()
    }
    expect((await db.outbox.toArray()).filter((e) => e.dead)).toHaveLength(0)
    expect(eng.getStatus().dead).toBe(0)
    expect(eng.getStatus().pending).toBe(10)

    fake.setNetwork('up')
    fake.calls.length = 0
    await eng.flush()
    await settle()
    expect(pushed().map((c) => `${c.op} ${(c.arg as { id: string }).id}`)).toEqual(
      Array.from({ length: 10 }, (_, i) => `upsert t${i}`),
    )
    expect(await db.outbox.count()).toBe(0)
    expect(eng.getStatus().pending).toBe(0)
  })

  it('navigator.onLine === false: no request is attempted; online delivers', async () => {
    offline(true)
    for (let i = 0; i < 3; i++) await eng.upsert(TEST_REMOTE, item(`o${i}`))
    await settle()
    expect(fake.calls).toHaveLength(0)
    expect(eng.getStatus().pending).toBe(3)

    offline(false)
    await eng.flush()
    await settle()
    expect(pushed()).toHaveLength(3)
    expect(eng.getStatus().pending).toBe(0)
  })
})

describe('server-answered failures', () => {
  it('RLS denial (42501) dead-letters at once while later entries still push', async () => {
    fake.rejectWith((_t, _op, id) => (id === 'bad' ? { code: '42501', message: 'rls', status: 403 } : null))
    await eng.upsert(TEST_REMOTE, item('good1'))
    await eng.upsert(TEST_REMOTE, item('bad'))
    await eng.upsert(TEST_REMOTE, item('good2'))
    await settle()
    await eng.flush()
    await settle()
    const bad = await db.outbox.where('rowId').equals('bad').first()
    expect(bad?.dead).toBe(1)
    expect(eng.getStatus().dead).toBe(1)
    expect(eng.getStatus().lastError).toMatch(/rifiutat/)
    expect(
      serverRows()
        .map((r) => r.id)
        .sort(),
    ).toEqual(['good1', 'good2'])
    expect(await testItems().get('bad')).toBeDefined()
  })

  it('a 500 is counted and goes dead exactly at try 8', async () => {
    fake.rejectWith(() => ({ code: 'XX000', message: 'boom', status: 500 }))
    await eng.upsert(TEST_REMOTE, item('flaky'))
    await settle() // try 1
    for (let i = 0; i < 6; i++) {
      await eng.flush()
      await settle()
    }
    const e7 = await db.outbox.where('rowId').equals('flaky').first()
    expect(e7?.tries).toBe(7)
    expect(e7?.dead ?? 0).toBe(0)
    await eng.flush()
    await settle()
    expect((await db.outbox.where('rowId').equals('flaky').first())?.dead).toBe(1)
  })

  it('a transient 500 shows as retrying until it goes through', async () => {
    fake.rejectWith(() => ({ code: 'XX000', message: 'boom', status: 500 }))
    await eng.upsert(TEST_REMOTE, item('flaky2'))
    await settle()
    expect(eng.getStatus()).toMatchObject({ pending: 1, retrying: 1, dead: 0 })
    fake.rejectWith(() => null)
    await eng.flush()
    await settle()
    expect(eng.getStatus()).toMatchObject({ pending: 0, retrying: 0 })
  })

  it('an outage (408, 429, 5xx but 500) waits: never counted, never dead (RV2)', async () => {
    for (const status of [408, 429, 502, 503, 504]) {
      fake.rejectWith(() => ({ code: '', message: 'down', status }))
      await eng.upsert(TEST_REMOTE, item('outage'))
      for (let i = 0; i < 9; i++) {
        await eng.flush()
        await settle()
      }
    }
    expect(eng.getStatus()).toMatchObject({ pending: 5, retrying: 0, dead: 0 })
    fake.rejectWith(() => null)
    await eng.flush()
    await settle()
    expect(serverRows().map((r) => r.id)).toEqual(['outage'])
  })

  it('an expired JWT (PGRST301 / 401) is never counted and never dead', async () => {
    fake.rejectWith(() => ({ code: 'PGRST301', message: 'jwt expired', status: 401 }))
    await eng.upsert(TEST_REMOTE, item('jwt'))
    for (let i = 0; i < 10; i++) {
      await eng.flush()
      await settle()
    }
    const e = await db.outbox.where('rowId').equals('jwt').first()
    expect(e?.dead ?? 0).toBe(0)
    expect(e?.tries ?? 0).toBe(0)
  })

  it.each([
    ['22P02', 'invalid uuid'],
    ['22007', 'invalid date'],
    ['42703', 'column does not exist'],
    ['PGRST204', 'column not in schema cache'],
  ])('a data/schema error (%s) dead-letters at once, never retried', async (code, message) => {
    fake.rejectWith((_t, _op, id) => (id === 'bad' ? { code, message, status: 400 } : null))
    await eng.upsert(TEST_REMOTE, item('bad'))
    await eng.upsert(TEST_REMOTE, item('good'))
    await settle()
    const bad = await db.outbox.where('rowId').equals('bad').first()
    expect(bad?.dead).toBe(1)
    expect(bad?.tries).toBe(1)
    expect(serverRows().map((r) => r.id)).toEqual(['good'])
  })

  it('uniqueViolationIsDone: a 23505 drops the entry as delivered, not dead', async () => {
    const eng2 = createCloudSync({ projectId: TEST_PROJECT, tables: [{ ...itemsTable, uniqueViolationIsDone: true }] })
    fake.rejectWith((_t, _op, id) => (id === 'dup' ? { code: '23505', message: 'duplicate key', status: 409 } : null))
    await eng2.upsert(TEST_REMOTE, item('dup'))
    await eng2.upsert(TEST_REMOTE, item('after'))
    await drain(async () => `${fake.calls.length}|${await db.outbox.count()}`)
    expect(await db.outbox.count()).toBe(0)
    expect(eng2.getStatus().dead).toBe(0)
    expect(serverRows().map((r) => r.id)).toEqual(['after'])
  })

  it('without the flag a 23505 still dead-letters', async () => {
    fake.rejectWith(() => ({ code: '23505', message: 'duplicate key', status: 409 }))
    await eng.upsert(TEST_REMOTE, item('dup'))
    await settle()
    expect((await db.outbox.toArray())[0]?.dead).toBe(1)
  })

  it('a bare 401 without a code is also an auth wait, not a try', async () => {
    fake.rejectWith(() => ({ message: 'unauthorized', status: 401 }))
    await eng.upsert(TEST_REMOTE, item('u401'))
    await settle()
    expect((await db.outbox.toArray())[0]?.tries ?? 0).toBe(0)
  })
})

describe('pull racing local writes', () => {
  it('a row created during a pull survives locally and reaches the server', async () => {
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    await eng.upsert(TEST_REMOTE, item('X'))
    release()
    await cycle
    await settle()
    await eng.flush()
    await settle()
    expect(await testItems().get('X')).toBeDefined()
    expect(serverRows().map((r) => r.id)).toContain('X')
  })

  it('a row edited during a pull is not clobbered by the stale select', async () => {
    const v1 = item('Y', 'v1')
    await testItems().put(v1)
    fake.remote.test_items = [row(v1)]
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    await eng.upsert(TEST_REMOTE, { ...v1, text: 'v2', updatedAt: 2 })
    release()
    await cycle
    await settle()
    expect((await testItems().get('Y'))?.text).toBe('v2')
  })

  it('a row deleted during a pull is not resurrected', async () => {
    const z = item('Z')
    await testItems().put(z)
    fake.remote.test_items = [row(z)]
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    await eng.remove(TEST_REMOTE, 'Z')
    release()
    await cycle
    await settle()
    expect(await testItems().get('Z')).toBeUndefined()
  })
})

describe('retryDead / discardDead', () => {
  it('retryDead: two dead edits of one row requeue as ONE push of the current state', async () => {
    let deny = true
    fake.rejectWith((_t, _op, id) => (deny && id === 'R' ? { code: '42501', message: 'rls', status: 403 } : null))
    await eng.upsert(TEST_REMOTE, item('R', 'v1'))
    await settle()
    await eng.upsert(TEST_REMOTE, item('R', 'v2'))
    await settle()
    expect(eng.getStatus().dead).toBe(2)

    deny = false
    fake.calls.length = 0
    await eng.retryDead()
    await settle()
    expect(await db.outbox.count()).toBe(0)
    expect(serverRows().find((r) => r.id === 'R')?.text).toBe('v2')
    expect(pushed().filter((c) => (c.arg as { id: string }).id === 'R')).toHaveLength(1)
    expect(eng.getStatus().dead).toBe(0)
    expect(eng.getStatus().lastError).toBeNull()
  })

  it('retryDead never rolls the server back to a stale dead payload', async () => {
    let deny = true
    fake.rejectWith((_t, _op, id) => (deny && id === 'R2' ? { code: '23505', message: 'dup', status: 409 } : null))
    await eng.upsert(TEST_REMOTE, item('R2', 'v1'))
    await settle()
    deny = false
    await eng.upsert(TEST_REMOTE, item('R2', 'v2'))
    await settle()
    await eng.retryDead()
    await settle()
    expect(serverRows().find((r) => r.id === 'R2')?.text).toBe('v2')
    expect((await testItems().get('R2'))?.text).toBe('v2')
  })

  it('retryDead requeues at the end in original relative order; a vanished row becomes a delete', async () => {
    fake.rejectWith((_t, _op, id) => (id !== 'ok' ? { code: '42501', message: 'rls', status: 403 } : null))
    await eng.upsert(TEST_REMOTE, item('a'))
    await eng.upsert(TEST_REMOTE, item('b'))
    await eng.upsert(TEST_REMOTE, item('ok'))
    await eng.remove(TEST_REMOTE, 'b')
    await settle()
    fake.rejectWith(null)
    fake.calls.length = 0
    await eng.retryDead()
    await settle()
    // a: still local -> upsert. b: gone locally -> delete. Original order a, b.
    expect(pushed().map((c) => `${c.op} ${c.op === 'delete' ? String(c.arg) : (c.arg as { id: string }).id}`)).toEqual([
      'upsert a',
      'delete b',
    ])
  })

  it('discardDead drops the tombstones; the next pull takes the server version', async () => {
    fake.remote.test_items = [row(item('D', 'server'))]
    fake.rejectWith((_t, op, id) =>
      op === 'upsert' && (id === 'D' || id === 'E') ? { code: '42501', message: 'rls', status: 403 } : null,
    )
    await eng.upsert(TEST_REMOTE, item('D', 'local'))
    await eng.upsert(TEST_REMOTE, item('E', 'local-only'))
    await settle()
    expect(eng.getStatus().dead).toBe(2)

    await eng.discardDead()
    await settle()
    expect(await db.outbox.count()).toBe(0)
    expect(eng.getStatus().dead).toBe(0)
    expect(eng.getStatus().lastError).toBeNull()
    expect((await testItems().get('D'))?.text).toBe('server')
    expect(await testItems().get('E')).toBeUndefined()
  })
})

describe('pull shield and remote rows', () => {
  it('a dead-lettered row is shielded from pull deletion', async () => {
    fake.rejectWith(() => ({ code: '42501', message: 'rls', status: 403 }))
    await eng.upsert(TEST_REMOTE, item('mine', 'local only'))
    await settle()
    expect((await db.outbox.toArray())[0]?.dead).toBe(1)
    fake.rejectWith(null)
    await eng.syncNow() // remote has no 'mine'
    await settle()
    expect((await testItems().get('mine'))?.text).toBe('local only')
  })

  it('the shield is per table: a dead test item does not freeze the same id in another table', async () => {
    eng = createCloudSync({ projectId: TEST_PROJECT, tables: [itemsTable, interestTable] })
    fake.rejectWith((t) => (t === TEST_REMOTE ? { code: '42501', message: 'rls', status: 403 } : null))
    await eng.upsert(TEST_REMOTE, item('x', 'mine'))
    await eng.upsert(TEST_REMOTE, item('y', 'mine'))
    await settle()
    expect((await db.outbox.toArray()).every((e) => e.table === TEST_REMOTE && e.dead === 1)).toBe(true)
    fake.rejectWith(null)
    // Same ids in event_interest: 'x' changed on the server, 'y' deleted there.
    await db.eventInterest.bulkPut([interest('x', 1), interest('y', 1)])
    fake.remote.event_interest = [interestTable.toRow(interest('x', -1, 5))]
    await eng.syncNow()
    await settle()
    expect((await db.eventInterest.get('x'))?.value).toBe(-1)
    expect(await db.eventInterest.get('y')).toBeUndefined()
    // The items themselves stay shielded (the server has none of them).
    expect((await testItems().get('x'))?.text).toBe('mine')
    expect((await testItems().get('y'))?.text).toBe('mine')
  })

  it('a pull removes local rows the server no longer has (when not shielded)', async () => {
    await testItems().put(item('gone'))
    fake.remote.test_items = [row(item('kept'))]
    await eng.syncNow()
    await settle()
    expect(await testItems().get('gone')).toBeUndefined()
    expect(await testItems().get('kept')).toBeDefined()
    expect(eng.getStatus().lastSyncedAt).not.toBeNull()
  })

  it('malformed remote rows are skipped and counted; pull does not crash', async () => {
    await testItems().put(item('m1', 'keep me'))
    fake.selectOverride.test_items = [row(item('ok')), null, { foo: 1 }, { id: 'm1', text: 42 }]
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(eng.syncNow()).resolves.toBeUndefined()
    await settle()
    expect(await testItems().get('ok')).toBeDefined()
    // remote copy unreadable: the local row must NOT be deleted
    expect((await testItems().get('m1'))?.text).toBe('keep me')
    expect(eng.getStatus().skipped).toBe(3)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('a failed select aborts the whole pull (no partial delete)', async () => {
    await testItems().put(item('local1'))
    fake.failNext('select', { message: 'down', status: 500 })
    await eng.syncNow()
    await settle()
    expect(await testItems().get('local1')).toBeDefined()
    expect(eng.getStatus().lastSyncedAt).toBeNull()
    expect(eng.getStatus().pullFailed).toBe(true)
    await eng.syncNow() // the next complete pull clears it
    await settle()
    expect(eng.getStatus().pullFailed).toBe(false)
  })

  it('a table past the 1000-row cap is fully pulled and no local row is deleted', async () => {
    const ids = Array.from({ length: 2500 }, (_, i) => `p${String(i).padStart(4, '0')}`)
    // Local copies on both sides of the 1000-row cap: an unpaged select would
    // only return p0000..p0999 and pull would delete the other three. (Few
    // local rows on purpose: overwriting thousands is slow on fake-indexeddb.)
    const atRisk = ['p1000', 'p1999', 'p2499']
    await testItems().bulkPut(['p0000', ...atRisk].map((id) => item(id, 'local')))
    fake.remote.test_items = ids.map((id) => row(item(id, 'server')))
    await eng.syncNow()
    await settle()
    expect(await testItems().count()).toBe(2500)
    for (const id of atRisk) expect((await testItems().get(id))?.text).toBe('server')
    expect(fake.calls.filter((c) => c.op === 'select')).toHaveLength(3)
    expect(eng.getStatus().lastSyncedAt).not.toBeNull()
  })

  it('a page error mid-way aborts the pull without deleting anything', async () => {
    const ids = Array.from({ length: 2500 }, (_, i) => `q${String(i).padStart(4, '0')}`)
    await testItems().bulkPut(ids.map((id) => item(id, 'local')))
    await testItems().put(item('zz-local-only'))
    fake.remote.test_items = ids.map((id) => row(item(id, 'server')))
    let selects = 0
    fake.rejectWith((_t, op) => (op === 'select' && ++selects === 2 ? { message: 'down', status: 500 } : null))
    await eng.syncNow()
    await settle()
    expect(await testItems().count()).toBe(2501)
    expect((await testItems().get('q0000'))?.text).toBe('local')
    expect(eng.getStatus().lastSyncedAt).toBeNull()
  })

  it('keyset paging: a row deleted on the server between two pages skips nothing', async () => {
    const ids = Array.from({ length: 2500 }, (_, i) => `k${String(i).padStart(4, '0')}`)
    // k1000 is the first row of page 2. With offset paging (range 1000..1999)
    // deleting a page-1 row before page 2 shifts k1000 into offset 999 and it
    // is never returned: pull would then delete the local copy.
    await testItems().bulkPut(['k1000', 'k2000'].map((id) => item(id, 'local')))
    fake.remote.test_items = ids.map((id) => row(item(id, 'server')))
    let selects = 0
    fake.rejectWith((_t, op) => {
      if (op === 'select' && ++selects === 2)
        fake.remote.test_items = (fake.remote.test_items ?? []).filter((r) => r.id !== 'k0005')
      return null
    })
    await eng.syncNow()
    await settle()
    expect((await testItems().get('k1000'))?.text).toBe('server')
    expect((await testItems().get('k2000'))?.text).toBe('server')
    expect(await testItems().count()).toBe(2500) // k0005 was read on page 1; the next pull drops it
    const pages = fake.calls.filter((c) => c.op === 'select')
    expect(pages).toHaveLength(3)
  })

  it('afterPull runs after a complete pull only', async () => {
    let runs = 0
    const eng2 = createCloudSync({
      projectId: TEST_PROJECT,
      tables: [itemsTable],
      afterPull: async () => {
        runs++
      },
    })
    await eng2.syncNow()
    expect(runs).toBe(1)
    fake.failNext('select', { message: 'down', status: 500 })
    await eng2.syncNow()
    expect(runs).toBe(1)
  })

  it('sign-out during the selects aborts the pull without touching local rows', async () => {
    await testItems().put(item('local1'))
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    fake.signOut()
    release()
    await cycle
    await settle()
    expect(await testItems().get('local1')).toBeDefined()
    expect(eng.getStatus().lastSyncedAt).toBeNull()
  })

  it('a user switch during the selects aborts the pull without touching local rows', async () => {
    await testItems().put(item('local1', 'mine'))
    fake.remote.test_items = [row(item('other'))]
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    fake.signIn('someone-else')
    release()
    await cycle
    await settle()
    expect((await testItems().get('local1'))?.text).toBe('mine')
    expect(await testItems().get('other')).toBeUndefined()
    expect(eng.getStatus().lastSyncedAt).toBeNull()
  })

  it('signed-out syncNow never deletes local rows and makes no request', async () => {
    await testItems().put(item('local1'))
    fake.signOut()
    await eng.syncNow()
    await settle()
    expect(await testItems().get('local1')).toBeDefined()
    expect(fake.calls).toHaveLength(0)
  })
})

describe('emptied cloud (RV2)', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => item(`e${String(i).padStart(3, '0')}`))
  const cycle = async (e: CloudSync = eng) => {
    await e.syncNow()
    await settle()
  }

  it('zero rows for a full table: nothing deleted, sync on hold', async () => {
    await testItems().bulkPut(many(21))
    await cycle()
    expect(await testItems().count()).toBe(21)
    expect(eng.getStatus()).toMatchObject({ emptyCloud: 21, lastSyncedAt: null })
  })

  it('a small table (20 rows) follows the server without asking', async () => {
    await testItems().bulkPut(many(20))
    await cycle()
    expect(await testItems().count()).toBe(0)
    expect(eng.getStatus().emptyCloud).toBe(0)
  })

  it('a large real cleanup (some rows left) is not questioned', async () => {
    const rows = many(100)
    await testItems().bulkPut(rows)
    fake.remote.test_items = rows.slice(0, 6).map(row)
    await cycle()
    expect(await testItems().count()).toBe(6)
  })

  it("this device's own pushes do not hide it, and later edits wait", async () => {
    await testItems().bulkPut(many(30))
    await eng.upsertMany(TEST_REMOTE, [item('new1'), item('new2'), item('new3')])
    await settle()
    expect(serverRows()).toHaveLength(3)
    await cycle()
    expect(eng.getStatus().emptyCloud).toBe(30)
    await eng.upsert(TEST_REMOTE, item('new4'))
    await cycle()
    expect(serverRows()).toHaveLength(3) // the outbox waits
    expect(eng.getStatus().pending).toBe(1)
    expect(await testItems().count()).toBe(34)
  })

  it('keepLocal sends every row back', async () => {
    await testItems().bulkPut(many(30))
    await cycle()
    await eng.keepLocal()
    await settle()
    expect(serverRows()).toHaveLength(30)
    expect(await testItems().count()).toBe(30)
    expect(eng.getStatus()).toMatchObject({ emptyCloud: 0, pending: 0 })
  })

  it('acceptEmpty drops the rows, sends what waited, and is asked again next time', async () => {
    await testItems().bulkPut(many(30))
    await cycle()
    await eng.upsert(TEST_REMOTE, item('mine'))
    await eng.acceptEmpty()
    await settle()
    expect((await testItems().toArray()).map((r) => r.id)).toEqual(['mine'])
    expect(serverRows().map((r) => r.id)).toEqual(['mine'])
    await testItems().bulkPut(many(30))
    fake.remote.test_items = []
    await cycle()
    expect(eng.getStatus().emptyCloud).toBeGreaterThan(20)
  })

  it('the hold ends by itself when the rows are back, and the outbox goes out', async () => {
    const rows = many(30)
    await testItems().bulkPut(rows)
    await cycle()
    await eng.upsert(TEST_REMOTE, item('waiting'))
    await settle()
    fake.remote.test_items = rows.map(row)
    await cycle()
    expect(eng.getStatus()).toMatchObject({ emptyCloud: 0, pending: 0 })
    expect(serverRows()).toHaveLength(31)
  })

  it('trustEmpty never asks', async () => {
    const trusting = createCloudSync({ projectId: TEST_PROJECT, tables: [itemsTable], trustEmpty: true })
    await testItems().bulkPut(many(30))
    await cycle(trusting)
    expect(await testItems().count()).toBe(0)
  })
})

describe('nested transaction', () => {
  it('engine.upsert inside a wrapper db.transaction still flushes cleanly', async () => {
    await db.transaction('rw', testItems(), db.outbox, async () => {
      await eng.upsert(TEST_REMOTE, item('n1'))
      await eng.upsert(TEST_REMOTE, item('n2'))
    })
    await settle()
    expect(
      serverRows()
        .map((r) => r.id)
        .sort(),
    ).toEqual(['n1', 'n2'])
    expect(await db.outbox.count()).toBe(0)
  })
})

describe('realtime (last-writer-wins)', () => {
  let stop: () => void
  beforeEach(async () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    await testItems().put(item('r', 'local', 10))
    fake.remote.test_items = [row(item('r', 'local', 10))]
    stop = eng.start()
    await settle()
    expect(fake.channels).toEqual(['test:test_items'])
  })
  afterEach(() => stop())

  const event = (eventType: string, t: TestItem | null, old: { id: string } | null = null) =>
    fake.emit(TEST_REMOTE, { eventType, new: t ? row(t) : null, old })
  const realtimeSettle = () => drain(async () => JSON.stringify(await testItems().toArray()))

  it('a newer event wins, a stale event is dropped', async () => {
    event('UPDATE', item('r', 'newer', 20))
    await realtimeSettle()
    expect((await testItems().get('r'))?.text).toBe('newer')
    event('UPDATE', item('r', 'stale', 5))
    await realtimeSettle()
    expect((await testItems().get('r'))?.text).toBe('newer')
  })

  it('an insert and a delete event apply', async () => {
    event('INSERT', item('fresh', 'hello', 3))
    await realtimeSettle()
    expect(await testItems().get('fresh')).toBeDefined()
    event('DELETE', null, { id: 'fresh' })
    await realtimeSettle()
    expect(await testItems().get('fresh')).toBeUndefined()
  })

  it('events for a row with a pending outbox entry are ignored', async () => {
    fake.setNetwork('down')
    await eng.upsert(TEST_REMOTE, item('r', 'mine', 30))
    await settle()
    event('UPDATE', item('r', 'theirs', 99))
    event('DELETE', null, { id: 'r' })
    await realtimeSettle()
    expect((await testItems().get('r'))?.text).toBe('mine')
  })

  it('a queued entry for the same id in ANOTHER table does not block the event', async () => {
    // e.g. a dead-lettered 👎 (event_interest) must not freeze the event's mark.
    await db.outbox.add({ table: 'event_interest', op: 'upsert', rowId: 'r', payload: interest('r'), ts: 1, dead: 1 })
    event('UPDATE', item('r', 'newer', 20))
    await realtimeSettle()
    expect((await testItems().get('r'))?.text).toBe('newer')
    event('DELETE', null, { id: 'r' })
    await realtimeSettle()
    expect(await testItems().get('r')).toBeUndefined()
  })

  it('an event arriving during a pull is applied after it, not overwritten by its stale snapshot', async () => {
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.filter((c) => c.op === 'select').length >= 2)
    // The pull's snapshot still says 'local' @10; the event is newer.
    event('UPDATE', item('r', 'newer', 20))
    await realtimeSettle()
    expect((await testItems().get('r'))?.text).toBe('local') // queued behind the pull
    release()
    await cycle
    await realtimeSettle()
    expect((await testItems().get('r'))?.text).toBe('newer')
  })

  it('a malformed event is ignored', async () => {
    fake.emit(TEST_REMOTE, { eventType: 'UPDATE', new: { id: 'r', text: 7 }, old: null })
    await realtimeSettle()
    expect((await testItems().get('r'))?.text).toBe('local')
  })
})

describe('beforeSync (per-user tables, L23)', () => {
  it('runs with the user id before anything is pushed; a throw aborts both flush and pull', async () => {
    const seen: string[] = []
    let fail = true
    const eng2 = createCloudSync({
      projectId: TEST_PROJECT,
      tables: [itemsTable],
      beforeSync: async (userId) => {
        seen.push(userId)
        if (fail) throw new Error('not yours')
      },
    })
    await testItems().put(item('local1'))
    fake.remote.test_items = []
    await eng2.upsert(TEST_REMOTE, item('n1'))
    await eng2.syncNow()
    await drain(async () => `${fake.calls.length}|${await db.outbox.count()}|${eng2.getStatus().syncing}`)
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.every((u) => u === 'test-user')).toBe(true)
    expect(fake.calls).toEqual([]) // no push, no select
    expect(await testItems().get('local1')).toBeDefined() // the aborted pull deleted nothing
    expect(await db.outbox.count()).toBe(1)

    fail = false
    await eng2.syncNow()
    await drain(async () => `${fake.calls.length}|${await db.outbox.count()}|${eng2.getStatus().syncing}`)
    expect(serverRows().map((r) => r.id)).toEqual(['n1'])
  })
})

describe('batched push (MO29)', () => {
  const ids = (c: { arg: unknown }) =>
    (Array.isArray(c.arg) ? c.arg : [c.arg]).map((a: unknown) => (typeof a === 'string' ? a : (a as { id: string }).id))
  const describeReq = (c: { op: string; table: string; arg: unknown }) =>
    `${c.op} ${c.table} ${Array.isArray(c.arg) ? `[${ids(c).join(',')}]` : ids(c)[0]}`
  const flushOnline = async (e: CloudSync = eng) => {
    offline(false)
    fake.calls.length = 0
    await e.flush()
    await settle()
  }

  it('a big run goes out as ceil(n / cap) requests, in order', async () => {
    offline(true)
    const n = 2 * BATCH_MAX_ROWS + 3
    const rows = Array.from({ length: n }, (_, i) => item(`t${String(i).padStart(5, '0')}`))
    await eng.upsertMany(TEST_REMOTE, rows)
    await settle()
    expect(eng.getStatus().pending).toBe(n)
    await flushOnline()
    expect(requests().map((c) => ids(c).length)).toEqual([BATCH_MAX_ROWS, BATCH_MAX_ROWS, 3])
    expect(pushed().map((c) => (c.arg as { id: string }).id)).toEqual(rows.map((r) => r.id))
    expect(serverRows()).toHaveLength(n)
    expect(await db.outbox.count()).toBe(0)
    expect(eng.getStatus()).toMatchObject({ pending: 0, dead: 0, retrying: 0 })
  })

  it('keeps the order across tables and ops; one entry still goes as a single row', async () => {
    const two = createCloudSync({ projectId: TEST_PROJECT, tables: [itemsTable, interestTable] })
    offline(true)
    await two.upsertMany(TEST_REMOTE, [item('a'), item('b')])
    await two.upsertMany('event_interest', [interest('x'), interest('y')])
    await two.removeMany(TEST_REMOTE, ['a', 'b'])
    await two.upsert(TEST_REMOTE, item('c'))
    await two.upsert('event_interest', interest('z'))
    await settle()
    await flushOnline(two)
    expect(requests().map(describeReq)).toEqual([
      'upsert test_items [a,b]',
      'upsert event_interest [x,y]',
      'delete test_items [a,b]',
      'upsert test_items c',
      'upsert event_interest z',
    ])
    expect(serverRows().map((r) => r.id)).toEqual(['c'])
    expect(await db.outbox.count()).toBe(0)
  })

  it('a repeated rowId ends the run, so the later write lands last', async () => {
    offline(true)
    await eng.upsert(TEST_REMOTE, item('a', 'first'))
    await eng.upsert(TEST_REMOTE, item('b'))
    await eng.upsert(TEST_REMOTE, item('a', 'second'))
    await eng.upsert(TEST_REMOTE, item('c'))
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['upsert test_items [a,b]', 'upsert test_items [a,c]'])
    expect(serverRows().find((r) => r.id === 'a')?.text).toBe('second')
  })

  it('deletes are batched with .in()', async () => {
    fake.remote.test_items = ['d1', 'd2', 'd3', 'keep'].map((id) => row(item(id)))
    offline(true)
    await eng.removeMany(TEST_REMOTE, ['d1', 'd2', 'd3'])
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['delete test_items [d1,d2,d3]'])
    expect(serverRows().map((r) => r.id)).toEqual(['keep'])
  })

  it('a poison row inside a batch dead-letters only that row; the rest goes through', async () => {
    fake.rejectWith((_t, _op, id) => (id === 'bad' ? { code: '42501', message: 'rls', status: 403 } : null))
    offline(true)
    await eng.upsertMany(TEST_REMOTE, [item('g1'), item('bad'), item('g2')])
    await settle()
    await flushOnline()
    // The batch is refused as a whole, then split in halves (F4) until the bad row stands alone.
    expect(requests().map(describeReq)).toEqual([
      'upsert test_items [g1,bad,g2]',
      'upsert test_items [g1,bad]',
      'upsert test_items g1',
      'upsert test_items bad',
      'upsert test_items g2',
    ])
    expect(
      serverRows()
        .map((r) => r.id)
        .sort(),
    ).toEqual(['g1', 'g2'])
    const left = await db.outbox.toArray()
    expect(left.map((e) => [e.rowId, e.dead, e.tries])).toEqual([['bad', 1, 1]])
    expect(eng.getStatus()).toMatchObject({ pending: 0, dead: 1 })
    expect(await testItems().get('bad')).toBeDefined()
  })

  it('a refused big batch is bisected: one poison row costs ~2·log2(n) requests, not n (F4)', async () => {
    const n = 64
    const rows = Array.from({ length: n }, (_, i) => item(`b${String(i).padStart(3, '0')}`))
    const bad = rows[37]!.id
    fake.rejectWith((_t, _op, id) => (id === bad ? { code: '23514', message: 'check', status: 400 } : null))
    offline(true)
    await eng.upsertMany(TEST_REMOTE, rows)
    await settle()
    await flushOnline()
    // 1 full batch + 2 halves per level (log2 64 = 6 levels).
    expect(requests().length).toBe(1 + 2 * 6)
    expect(serverRows()).toHaveLength(n - 1)
    const left = await db.outbox.toArray()
    expect(left.map((e) => [e.rowId, e.dead, e.tries])).toEqual([[bad, 1, 1]])
    expect(eng.getStatus()).toMatchObject({ pending: 0, dead: 1 })
  })

  it('bisecting deletes: the good ids go, the refused one is dead-lettered', async () => {
    fake.remote.test_items = ['d1', 'd2', 'no', 'd3'].map((id) => row(item(id)))
    fake.rejectWith((_t, op, id) =>
      op === 'delete' && id === 'no' ? { code: '42501', message: 'rls', status: 403 } : null,
    )
    offline(true)
    await eng.removeMany(TEST_REMOTE, ['d1', 'd2', 'no', 'd3'])
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual([
      'delete test_items [d1,d2,no,d3]',
      'delete test_items [d1,d2]',
      'delete test_items [no,d3]',
      'delete test_items no',
      'delete test_items d3',
    ])
    expect(serverRows().map((r) => r.id)).toEqual(['no'])
    expect((await db.outbox.toArray()).map((e) => [e.rowId, e.dead])).toEqual([['no', 1]])
  })

  it('unreachable while bisecting: stops, nothing counted', async () => {
    offline(true)
    await eng.upsertMany(TEST_REMOTE, [item('a'), item('bad'), item('c'), item('d')])
    await settle()
    // The full batch is refused (poison); every request after it gets no answer.
    fake.rejectWith((_t, _op, id) => {
      if (fake.calls.length > 1) return { code: '', message: 'Failed to fetch', status: 0 }
      return id === 'bad' ? { code: '42501', message: 'rls', status: 403 } : null
    })
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['upsert test_items [a,bad,c,d]', 'upsert test_items [a,bad]'])
    const left = await db.outbox.toArray()
    expect(left).toHaveLength(4)
    expect(left.every((e) => !e.dead && !e.tries)).toBe(true)
  })

  it('23505 on a uniqueViolationIsDone table inside a batch: that row counts as delivered', async () => {
    const uniq = createCloudSync({ projectId: TEST_PROJECT, tables: [{ ...itemsTable, uniqueViolationIsDone: true }] })
    fake.rejectWith((_t, _op, id) => (id === 'dup' ? { code: '23505', message: 'dup', status: 409 } : null))
    offline(true)
    await uniq.upsertMany(TEST_REMOTE, [item('u1'), item('dup'), item('u2')])
    await settle()
    await flushOnline(uniq)
    expect(await db.outbox.count()).toBe(0)
    expect(uniq.getStatus()).toMatchObject({ pending: 0, dead: 0 })
  })

  it('unreachable mid-run: stops, nothing dead-lettered, no tries counted', async () => {
    const n = BATCH_MAX_ROWS + 50
    const rows = Array.from({ length: n }, (_, i) => item(`t${String(i).padStart(5, '0')}`))
    // The second batch's rows get no answer (fetch failure: status 0, no code).
    const late = new Set(rows.slice(BATCH_MAX_ROWS).map((r) => r.id))
    fake.rejectWith((_t, _op, id) => (late.has(id) ? { code: '', message: 'Failed to fetch', status: 0 } : null))
    offline(true)
    await eng.upsertMany(TEST_REMOTE, rows)
    await settle()
    await flushOnline()
    expect(requests().map((c) => ids(c).length)).toEqual([BATCH_MAX_ROWS, 50])
    const left = await db.outbox.toArray()
    expect(left).toHaveLength(50)
    expect(left.every((e) => !e.dead && !e.tries)).toBe(true)
    expect(eng.getStatus()).toMatchObject({ pending: 50, dead: 0, retrying: 0 })

    fake.rejectWith(null)
    await flushOnline()
    expect(await db.outbox.count()).toBe(0)
    expect(serverRows()).toHaveLength(n)
  })

  it('a transient 500 on a batch counts one try on the first row and stops, as before', async () => {
    fake.rejectWith(() => ({ code: 'XX000', message: 'boom', status: 500 }))
    offline(true)
    await eng.upsertMany(TEST_REMOTE, [item('f1'), item('f2'), item('f3')])
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['upsert test_items [f1,f2,f3]', 'upsert test_items f1'])
    const left = await db.outbox.orderBy('seq').toArray()
    expect(left.map((e) => [e.rowId, e.tries ?? 0, e.dead ?? 0])).toEqual([
      ['f1', 1, 0],
      ['f2', 0, 0],
      ['f3', 0, 0],
    ])
    expect(eng.getStatus()).toMatchObject({ pending: 3, retrying: 1, dead: 0 })
  })

  it("other projects' entries and dead-letters do not split a run and stay untouched", async () => {
    offline(true)
    await eng.upsert(TEST_REMOTE, item('a'))
    await db.outbox.add({ table: 'event_interest', op: 'upsert', rowId: 'other', payload: interest('other'), ts: 1 })
    await db.outbox.add({
      table: TEST_REMOTE,
      op: 'upsert',
      rowId: 'deadrow',
      payload: item('deadrow'),
      ts: 1,
      dead: 1,
    })
    await eng.upsert(TEST_REMOTE, item('b'))
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['upsert test_items [a,b]'])
    expect((await db.outbox.toArray()).map((e) => e.rowId).sort()).toEqual(['deadrow', 'other'])
    expect(eng.getStatus()).toMatchObject({ pending: 0, dead: 1 })
  })
})

describe('planRuns', () => {
  let seq = 0
  const up = (rowId: string, table: OutboxEntry['table'] = TEST_REMOTE): OutboxEntry => ({
    seq: ++seq,
    table,
    op: 'upsert',
    rowId,
    payload: item(rowId),
    ts: 1,
  })
  const del = (rowId: string): OutboxEntry => ({ seq: ++seq, table: TEST_REMOTE, op: 'delete', rowId, ts: 1 })
  const sizes = (
    entries: OutboxEntry[],
    toRow = (e: OutboxEntry) => ({ id: e.rowId }) as Record<string, unknown> | null,
  ) => planRuns(entries, toRow).map((r) => r.entries.map((e) => e.rowId).join(','))

  it('rows that send different columns never share a run (nothing defaulted or nulled)', () => {
    const toRow = (e: OutboxEntry) => (e.rowId === 'b' ? { id: e.rowId, note: 'x' } : { id: e.rowId, note: undefined })
    expect(sizes([up('a'), up('c'), up('b'), up('d')], toRow)).toEqual(['a,c', 'b', 'd'])
    // Undefined values are not sent at all.
    expect(planRuns([up('a'), up('c')], toRow)[0]!.rows).toEqual([{ id: 'a' }, { id: 'c' }])
  })

  it('an upsert the mapper cannot map goes alone', () => {
    expect(sizes([up('a'), up('x'), up('b')], (e) => (e.rowId === 'x' ? null : { id: e.rowId }))).toEqual([
      'a',
      'x',
      'b',
    ])
  })

  it('delete runs are capped by the id length (URL) and ids needing escapes go alone', () => {
    const long = 'k'.repeat(1000)
    const entries = ['1', '2', '3', '4', '5'].map((i) => del(`${long}${i}`))
    const runs = planRuns(entries, () => null)
    expect(runs.every((r) => r.entries.reduce((n, e) => n + e.rowId.length + 3, 0) <= BATCH_MAX_URL_IDS)).toBe(true)
    expect(runs.flatMap((r) => r.entries)).toEqual(entries)
    expect(sizes([del('a'), del('q"x'), del('b')])).toEqual(['a', 'q"x', 'b'])
  })
})
