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
import type { EventInterest, OutboxEntry, Todo } from './db'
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

interface TodoRow {
  id: string
  text: string
  done: boolean
  created_at: number
  updated_at: number
}
const todosTable: TableSync<Todo, TodoRow> = {
  remote: 'todos',
  table: () => db.todos,
  columns: 'id, text, done, created_at, updated_at',
  realtime: true,
  updatedAt: (t) => t.updatedAt,
  toRow: (t) => ({
    id: t.id,
    text: t.text,
    done: t.done === 1,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
  }),
  fromRow: (r) => {
    if (typeof r.text !== 'string') throw new Error('bad row')
    return {
      id: r.id,
      text: r.text,
      done: r.done ? 1 : 0,
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }
  },
}

// A second table whose ids collide with todos' on purpose: in the app,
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

const todo = (id: string, text = id, updatedAt = 1): Todo => ({
  id,
  text,
  done: 0,
  createdAt: 1,
  updatedAt,
})
const row = (t: Todo) => todosTable.toRow(t)
const serverRows = () => (fake.remote.todos ?? []) as unknown as TodoRow[]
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
  eng = createCloudSync({ projectId: 'todo', tables: [todosTable] })
})
afterEach(async () => {
  await settle()
  vi.unstubAllGlobals()
})

describe('offline edits are never dead-lettered', () => {
  it('network down (onLine lies): 10 edits stay pending, then deliver in order', async () => {
    fake.setNetwork('down')
    for (let i = 0; i < 10; i++) {
      await eng.upsert('todos', todo(`t${i}`))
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
    for (let i = 0; i < 3; i++) await eng.upsert('todos', todo(`o${i}`))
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
    await eng.upsert('todos', todo('good1'))
    await eng.upsert('todos', todo('bad'))
    await eng.upsert('todos', todo('good2'))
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
    expect(await db.todos.get('bad')).toBeDefined()
  })

  it('a 500 is counted and goes dead exactly at try 8', async () => {
    fake.rejectWith(() => ({ code: 'XX000', message: 'boom', status: 500 }))
    await eng.upsert('todos', todo('flaky'))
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
    await eng.upsert('todos', todo('flaky2'))
    await settle()
    expect(eng.getStatus()).toMatchObject({ pending: 1, retrying: 1, dead: 0 })
    fake.rejectWith(() => null)
    await eng.flush()
    await settle()
    expect(eng.getStatus()).toMatchObject({ pending: 0, retrying: 0 })
  })

  it('an expired JWT (PGRST301 / 401) is never counted and never dead', async () => {
    fake.rejectWith(() => ({ code: 'PGRST301', message: 'jwt expired', status: 401 }))
    await eng.upsert('todos', todo('jwt'))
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
    await eng.upsert('todos', todo('bad'))
    await eng.upsert('todos', todo('good'))
    await settle()
    const bad = await db.outbox.where('rowId').equals('bad').first()
    expect(bad?.dead).toBe(1)
    expect(bad?.tries).toBe(1)
    expect(serverRows().map((r) => r.id)).toEqual(['good'])
  })

  it('uniqueViolationIsDone: a 23505 drops the entry as delivered, not dead', async () => {
    const eng2 = createCloudSync({ projectId: 'todo', tables: [{ ...todosTable, uniqueViolationIsDone: true }] })
    fake.rejectWith((_t, _op, id) => (id === 'dup' ? { code: '23505', message: 'duplicate key', status: 409 } : null))
    await eng2.upsert('todos', todo('dup'))
    await eng2.upsert('todos', todo('after'))
    await drain(async () => `${fake.calls.length}|${await db.outbox.count()}`)
    expect(await db.outbox.count()).toBe(0)
    expect(eng2.getStatus().dead).toBe(0)
    expect(serverRows().map((r) => r.id)).toEqual(['after'])
  })

  it('without the flag a 23505 still dead-letters', async () => {
    fake.rejectWith(() => ({ code: '23505', message: 'duplicate key', status: 409 }))
    await eng.upsert('todos', todo('dup'))
    await settle()
    expect((await db.outbox.toArray())[0]?.dead).toBe(1)
  })

  it('a bare 401 without a code is also an auth wait, not a try', async () => {
    fake.rejectWith(() => ({ message: 'unauthorized', status: 401 }))
    await eng.upsert('todos', todo('u401'))
    await settle()
    expect((await db.outbox.toArray())[0]?.tries ?? 0).toBe(0)
  })
})

describe('pull racing local writes', () => {
  it('a row created during a pull survives locally and reaches the server', async () => {
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    await eng.upsert('todos', todo('X'))
    release()
    await cycle
    await settle()
    await eng.flush()
    await settle()
    expect(await db.todos.get('X')).toBeDefined()
    expect(serverRows().map((r) => r.id)).toContain('X')
  })

  it('a row edited during a pull is not clobbered by the stale select', async () => {
    const v1 = todo('Y', 'v1')
    await db.todos.put(v1)
    fake.remote.todos = [row(v1)]
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    await eng.upsert('todos', { ...v1, text: 'v2', updatedAt: 2 })
    release()
    await cycle
    await settle()
    expect((await db.todos.get('Y'))?.text).toBe('v2')
  })

  it('a row deleted during a pull is not resurrected', async () => {
    const z = todo('Z')
    await db.todos.put(z)
    fake.remote.todos = [row(z)]
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    await eng.remove('todos', 'Z')
    release()
    await cycle
    await settle()
    expect(await db.todos.get('Z')).toBeUndefined()
  })
})

describe('retryDead / discardDead', () => {
  it('retryDead: two dead edits of one row requeue as ONE push of the current state', async () => {
    let deny = true
    fake.rejectWith((_t, _op, id) => (deny && id === 'R' ? { code: '42501', message: 'rls', status: 403 } : null))
    await eng.upsert('todos', todo('R', 'v1'))
    await settle()
    await eng.upsert('todos', todo('R', 'v2'))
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
    await eng.upsert('todos', todo('R2', 'v1'))
    await settle()
    deny = false
    await eng.upsert('todos', todo('R2', 'v2'))
    await settle()
    await eng.retryDead()
    await settle()
    expect(serverRows().find((r) => r.id === 'R2')?.text).toBe('v2')
    expect((await db.todos.get('R2'))?.text).toBe('v2')
  })

  it('retryDead requeues at the end in original relative order; a vanished row becomes a delete', async () => {
    fake.rejectWith((_t, _op, id) => (id !== 'ok' ? { code: '42501', message: 'rls', status: 403 } : null))
    await eng.upsert('todos', todo('a'))
    await eng.upsert('todos', todo('b'))
    await eng.upsert('todos', todo('ok'))
    await eng.remove('todos', 'b')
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
    fake.remote.todos = [row(todo('D', 'server'))]
    fake.rejectWith((_t, op, id) =>
      op === 'upsert' && (id === 'D' || id === 'E') ? { code: '42501', message: 'rls', status: 403 } : null,
    )
    await eng.upsert('todos', todo('D', 'local'))
    await eng.upsert('todos', todo('E', 'local-only'))
    await settle()
    expect(eng.getStatus().dead).toBe(2)

    await eng.discardDead()
    await settle()
    expect(await db.outbox.count()).toBe(0)
    expect(eng.getStatus().dead).toBe(0)
    expect(eng.getStatus().lastError).toBeNull()
    expect((await db.todos.get('D'))?.text).toBe('server')
    expect(await db.todos.get('E')).toBeUndefined()
  })
})

describe('pull shield and remote rows', () => {
  it('a dead-lettered row is shielded from pull deletion', async () => {
    fake.rejectWith(() => ({ code: '42501', message: 'rls', status: 403 }))
    await eng.upsert('todos', todo('mine', 'local only'))
    await settle()
    expect((await db.outbox.toArray())[0]?.dead).toBe(1)
    fake.rejectWith(null)
    await eng.syncNow() // remote has no 'mine'
    await settle()
    expect((await db.todos.get('mine'))?.text).toBe('local only')
  })

  it('the shield is per table: a dead todo does not freeze the same id in another table', async () => {
    eng = createCloudSync({ projectId: 'todo', tables: [todosTable, interestTable] })
    fake.rejectWith((t) => (t === 'todos' ? { code: '42501', message: 'rls', status: 403 } : null))
    await eng.upsert('todos', todo('x', 'mine'))
    await eng.upsert('todos', todo('y', 'mine'))
    await settle()
    expect((await db.outbox.toArray()).every((e) => e.table === 'todos' && e.dead === 1)).toBe(true)
    fake.rejectWith(null)
    // Same ids in event_interest: 'x' changed on the server, 'y' deleted there.
    await db.eventInterest.bulkPut([interest('x', 1), interest('y', 1)])
    fake.remote.event_interest = [interestTable.toRow(interest('x', -1, 5))]
    await eng.syncNow()
    await settle()
    expect((await db.eventInterest.get('x'))?.value).toBe(-1)
    expect(await db.eventInterest.get('y')).toBeUndefined()
    // The todos themselves stay shielded (the server has none of them).
    expect((await db.todos.get('x'))?.text).toBe('mine')
    expect((await db.todos.get('y'))?.text).toBe('mine')
  })

  it('a pull removes local rows the server no longer has (when not shielded)', async () => {
    await db.todos.put(todo('gone'))
    fake.remote.todos = [row(todo('kept'))]
    await eng.syncNow()
    await settle()
    expect(await db.todos.get('gone')).toBeUndefined()
    expect(await db.todos.get('kept')).toBeDefined()
    expect(eng.getStatus().lastSyncedAt).not.toBeNull()
  })

  it('malformed remote rows are skipped and counted; pull does not crash', async () => {
    await db.todos.put(todo('m1', 'keep me'))
    fake.selectOverride.todos = [row(todo('ok')), null, { foo: 1 }, { id: 'm1', text: 42 }]
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(eng.syncNow()).resolves.toBeUndefined()
    await settle()
    expect(await db.todos.get('ok')).toBeDefined()
    // remote copy unreadable: the local row must NOT be deleted
    expect((await db.todos.get('m1'))?.text).toBe('keep me')
    expect(eng.getStatus().skipped).toBe(3)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('a failed select aborts the whole pull (no partial delete)', async () => {
    await db.todos.put(todo('local1'))
    fake.failNext('select', { message: 'down', status: 500 })
    await eng.syncNow()
    await settle()
    expect(await db.todos.get('local1')).toBeDefined()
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
    await db.todos.bulkPut(['p0000', ...atRisk].map((id) => todo(id, 'local')))
    fake.remote.todos = ids.map((id) => row(todo(id, 'server')))
    await eng.syncNow()
    await settle()
    expect(await db.todos.count()).toBe(2500)
    for (const id of atRisk) expect((await db.todos.get(id))?.text).toBe('server')
    expect(fake.calls.filter((c) => c.op === 'select')).toHaveLength(3)
    expect(eng.getStatus().lastSyncedAt).not.toBeNull()
  })

  it('a page error mid-way aborts the pull without deleting anything', async () => {
    const ids = Array.from({ length: 2500 }, (_, i) => `q${String(i).padStart(4, '0')}`)
    await db.todos.bulkPut(ids.map((id) => todo(id, 'local')))
    await db.todos.put(todo('zz-local-only'))
    fake.remote.todos = ids.map((id) => row(todo(id, 'server')))
    let selects = 0
    fake.rejectWith((_t, op) => (op === 'select' && ++selects === 2 ? { message: 'down', status: 500 } : null))
    await eng.syncNow()
    await settle()
    expect(await db.todos.count()).toBe(2501)
    expect((await db.todos.get('q0000'))?.text).toBe('local')
    expect(eng.getStatus().lastSyncedAt).toBeNull()
  })

  it('keyset paging: a row deleted on the server between two pages skips nothing', async () => {
    const ids = Array.from({ length: 2500 }, (_, i) => `k${String(i).padStart(4, '0')}`)
    // k1000 is the first row of page 2. With offset paging (range 1000..1999)
    // deleting a page-1 row before page 2 shifts k1000 into offset 999 and it
    // is never returned: pull would then delete the local copy.
    await db.todos.bulkPut(['k1000', 'k2000'].map((id) => todo(id, 'local')))
    fake.remote.todos = ids.map((id) => row(todo(id, 'server')))
    let selects = 0
    fake.rejectWith((_t, op) => {
      if (op === 'select' && ++selects === 2)
        fake.remote.todos = (fake.remote.todos ?? []).filter((r) => r.id !== 'k0005')
      return null
    })
    await eng.syncNow()
    await settle()
    expect((await db.todos.get('k1000'))?.text).toBe('server')
    expect((await db.todos.get('k2000'))?.text).toBe('server')
    expect(await db.todos.count()).toBe(2500) // k0005 was read on page 1; the next pull drops it
    const pages = fake.calls.filter((c) => c.op === 'select')
    expect(pages).toHaveLength(3)
  })

  it('afterPull runs after a complete pull only', async () => {
    let runs = 0
    const eng2 = createCloudSync({
      projectId: 'todo',
      tables: [todosTable],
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
    await db.todos.put(todo('local1'))
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    fake.signOut()
    release()
    await cycle
    await settle()
    expect(await db.todos.get('local1')).toBeDefined()
    expect(eng.getStatus().lastSyncedAt).toBeNull()
  })

  it('a user switch during the selects aborts the pull without touching local rows', async () => {
    await db.todos.put(todo('local1', 'mine'))
    fake.remote.todos = [row(todo('other'))]
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.some((c) => c.op === 'select'))
    fake.signIn('someone-else')
    release()
    await cycle
    await settle()
    expect((await db.todos.get('local1'))?.text).toBe('mine')
    expect(await db.todos.get('other')).toBeUndefined()
    expect(eng.getStatus().lastSyncedAt).toBeNull()
  })

  it('signed-out syncNow never deletes local rows and makes no request', async () => {
    await db.todos.put(todo('local1'))
    fake.signOut()
    await eng.syncNow()
    await settle()
    expect(await db.todos.get('local1')).toBeDefined()
    expect(fake.calls).toHaveLength(0)
  })
})

describe('nested transaction', () => {
  it('engine.upsert inside a wrapper db.transaction still flushes cleanly', async () => {
    await db.transaction('rw', db.todos, db.outbox, async () => {
      await eng.upsert('todos', todo('n1'))
      await eng.upsert('todos', todo('n2'))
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
    await db.todos.put(todo('r', 'local', 10))
    fake.remote.todos = [row(todo('r', 'local', 10))]
    stop = eng.start()
    await settle()
    expect(fake.channels).toEqual(['todo:todos'])
  })
  afterEach(() => stop())

  const event = (eventType: string, t: Todo | null, old: { id: string } | null = null) =>
    fake.emit('todos', { eventType, new: t ? row(t) : null, old })
  const realtimeSettle = () => drain(async () => JSON.stringify(await db.todos.toArray()))

  it('a newer event wins, a stale event is dropped', async () => {
    event('UPDATE', todo('r', 'newer', 20))
    await realtimeSettle()
    expect((await db.todos.get('r'))?.text).toBe('newer')
    event('UPDATE', todo('r', 'stale', 5))
    await realtimeSettle()
    expect((await db.todos.get('r'))?.text).toBe('newer')
  })

  it('an insert and a delete event apply', async () => {
    event('INSERT', todo('fresh', 'hello', 3))
    await realtimeSettle()
    expect(await db.todos.get('fresh')).toBeDefined()
    event('DELETE', null, { id: 'fresh' })
    await realtimeSettle()
    expect(await db.todos.get('fresh')).toBeUndefined()
  })

  it('events for a row with a pending outbox entry are ignored', async () => {
    fake.setNetwork('down')
    await eng.upsert('todos', todo('r', 'mine', 30))
    await settle()
    event('UPDATE', todo('r', 'theirs', 99))
    event('DELETE', null, { id: 'r' })
    await realtimeSettle()
    expect((await db.todos.get('r'))?.text).toBe('mine')
  })

  it('a queued entry for the same id in ANOTHER table does not block the event', async () => {
    // e.g. a dead-lettered 👎 (event_interest) must not freeze the event's mark.
    await db.outbox.add({ table: 'event_interest', op: 'upsert', rowId: 'r', payload: interest('r'), ts: 1, dead: 1 })
    event('UPDATE', todo('r', 'newer', 20))
    await realtimeSettle()
    expect((await db.todos.get('r'))?.text).toBe('newer')
    event('DELETE', null, { id: 'r' })
    await realtimeSettle()
    expect(await db.todos.get('r')).toBeUndefined()
  })

  it('an event arriving during a pull is applied after it, not overwritten by its stale snapshot', async () => {
    const release = fake.holdSelects()
    const cycle = eng.syncNow()
    await until(() => fake.calls.filter((c) => c.op === 'select').length >= 2)
    // The pull's snapshot still says 'local' @10; the event is newer.
    event('UPDATE', todo('r', 'newer', 20))
    await realtimeSettle()
    expect((await db.todos.get('r'))?.text).toBe('local') // queued behind the pull
    release()
    await cycle
    await realtimeSettle()
    expect((await db.todos.get('r'))?.text).toBe('newer')
  })

  it('a malformed event is ignored', async () => {
    fake.emit('todos', { eventType: 'UPDATE', new: { id: 'r', text: 7 }, old: null })
    await realtimeSettle()
    expect((await db.todos.get('r'))?.text).toBe('local')
  })
})

describe('beforeSync (per-user tables, L23)', () => {
  it('runs with the user id before anything is pushed; a throw aborts both flush and pull', async () => {
    const seen: string[] = []
    let fail = true
    const eng2 = createCloudSync({
      projectId: 'todo',
      tables: [todosTable],
      beforeSync: async (userId) => {
        seen.push(userId)
        if (fail) throw new Error('not yours')
      },
    })
    await db.todos.put(todo('local1'))
    fake.remote.todos = []
    await eng2.upsert('todos', todo('n1'))
    await eng2.syncNow()
    await drain(async () => `${fake.calls.length}|${await db.outbox.count()}|${eng2.getStatus().syncing}`)
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.every((u) => u === 'test-user')).toBe(true)
    expect(fake.calls).toEqual([]) // no push, no select
    expect(await db.todos.get('local1')).toBeDefined() // the aborted pull deleted nothing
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
    const rows = Array.from({ length: n }, (_, i) => todo(`t${String(i).padStart(5, '0')}`))
    await eng.upsertMany('todos', rows)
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
    const two = createCloudSync({ projectId: 'todo', tables: [todosTable, interestTable] })
    offline(true)
    await two.upsertMany('todos', [todo('a'), todo('b')])
    await two.upsertMany('event_interest', [interest('x'), interest('y')])
    await two.removeMany('todos', ['a', 'b'])
    await two.upsert('todos', todo('c'))
    await two.upsert('event_interest', interest('z'))
    await settle()
    await flushOnline(two)
    expect(requests().map(describeReq)).toEqual([
      'upsert todos [a,b]',
      'upsert event_interest [x,y]',
      'delete todos [a,b]',
      'upsert todos c',
      'upsert event_interest z',
    ])
    expect(serverRows().map((r) => r.id)).toEqual(['c'])
    expect(await db.outbox.count()).toBe(0)
  })

  it('a repeated rowId ends the run, so the later write lands last', async () => {
    offline(true)
    await eng.upsert('todos', todo('a', 'first'))
    await eng.upsert('todos', todo('b'))
    await eng.upsert('todos', todo('a', 'second'))
    await eng.upsert('todos', todo('c'))
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['upsert todos [a,b]', 'upsert todos [a,c]'])
    expect(serverRows().find((r) => r.id === 'a')?.text).toBe('second')
  })

  it('deletes are batched with .in()', async () => {
    fake.remote.todos = ['d1', 'd2', 'd3', 'keep'].map((id) => row(todo(id)))
    offline(true)
    await eng.removeMany('todos', ['d1', 'd2', 'd3'])
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['delete todos [d1,d2,d3]'])
    expect(serverRows().map((r) => r.id)).toEqual(['keep'])
  })

  it('a poison row inside a batch dead-letters only that row; the rest goes through', async () => {
    fake.rejectWith((_t, _op, id) => (id === 'bad' ? { code: '42501', message: 'rls', status: 403 } : null))
    offline(true)
    await eng.upsertMany('todos', [todo('g1'), todo('bad'), todo('g2')])
    await settle()
    await flushOnline()
    // The batch is refused as a whole, then replayed one entry at a time.
    expect(requests().map(describeReq)).toEqual([
      'upsert todos [g1,bad,g2]',
      'upsert todos g1',
      'upsert todos bad',
      'upsert todos g2',
    ])
    expect(
      serverRows()
        .map((r) => r.id)
        .sort(),
    ).toEqual(['g1', 'g2'])
    const left = await db.outbox.toArray()
    expect(left.map((e) => [e.rowId, e.dead, e.tries])).toEqual([['bad', 1, 1]])
    expect(eng.getStatus()).toMatchObject({ pending: 0, dead: 1 })
    expect(await db.todos.get('bad')).toBeDefined()
  })

  it('23505 on a uniqueViolationIsDone table inside a batch: that row counts as delivered', async () => {
    const uniq = createCloudSync({ projectId: 'todo', tables: [{ ...todosTable, uniqueViolationIsDone: true }] })
    fake.rejectWith((_t, _op, id) => (id === 'dup' ? { code: '23505', message: 'dup', status: 409 } : null))
    offline(true)
    await uniq.upsertMany('todos', [todo('u1'), todo('dup'), todo('u2')])
    await settle()
    await flushOnline(uniq)
    expect(await db.outbox.count()).toBe(0)
    expect(uniq.getStatus()).toMatchObject({ pending: 0, dead: 0 })
  })

  it('unreachable mid-run: stops, nothing dead-lettered, no tries counted', async () => {
    const n = BATCH_MAX_ROWS + 50
    const rows = Array.from({ length: n }, (_, i) => todo(`t${String(i).padStart(5, '0')}`))
    // The second batch's rows get no answer (fetch failure: status 0, no code).
    const late = new Set(rows.slice(BATCH_MAX_ROWS).map((r) => r.id))
    fake.rejectWith((_t, _op, id) => (late.has(id) ? { code: '', message: 'Failed to fetch', status: 0 } : null))
    offline(true)
    await eng.upsertMany('todos', rows)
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
    await eng.upsertMany('todos', [todo('f1'), todo('f2'), todo('f3')])
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['upsert todos [f1,f2,f3]', 'upsert todos f1'])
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
    await eng.upsert('todos', todo('a'))
    await db.outbox.add({ table: 'event_interest', op: 'upsert', rowId: 'other', payload: interest('other'), ts: 1 })
    await db.outbox.add({ table: 'todos', op: 'upsert', rowId: 'deadrow', payload: todo('deadrow'), ts: 1, dead: 1 })
    await eng.upsert('todos', todo('b'))
    await settle()
    await flushOnline()
    expect(requests().map(describeReq)).toEqual(['upsert todos [a,b]'])
    expect((await db.outbox.toArray()).map((e) => e.rowId).sort()).toEqual(['deadrow', 'other'])
    expect(eng.getStatus()).toMatchObject({ pending: 0, dead: 1 })
  })
})

describe('planRuns', () => {
  let seq = 0
  const up = (rowId: string, table: OutboxEntry['table'] = 'todos'): OutboxEntry => ({
    seq: ++seq,
    table,
    op: 'upsert',
    rowId,
    payload: todo(rowId),
    ts: 1,
  })
  const del = (rowId: string): OutboxEntry => ({ seq: ++seq, table: 'todos', op: 'delete', rowId, ts: 1 })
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
